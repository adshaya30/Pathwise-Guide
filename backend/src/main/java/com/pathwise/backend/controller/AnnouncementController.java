package com.pathwise.backend.controller;

import com.pathwise.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class AnnouncementController {
    private final JdbcTemplate db;
    private final UserRepository users;

    public enum Audience { ALL, BEFORE, AFTER }
    public enum Destination { NONE, DASHBOARD, SAVED, RESULTS, ELIGIBILITY, CUTOFFS, COURSES, INTEREST }
    public record Notice(UUID id, Audience audience, Destination destination, String title, String body,
                         String titleTa, String bodyTa, String titleSi, String bodySi) {}
    public record Receipt(Set<UUID> ids) {}

    private UUID account(Principal principal) {
        return users.findByEmail(principal.getName()).orElseThrow(
            () -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)).getId();
    }

    private static void require(boolean valid) {
        if (!valid) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid announcement request");
    }

    private static String clean(String text, int max) {
        String value = text == null ? "" : text.strip();
        require(value.length() <= max);
        return value;
    }

    // Both routes use the authenticated account. A portal selects content, never a user.
    @GetMapping("/api/user/notifications")
    public List<java.util.Map<String, Object>> inbox(Principal principal, @RequestParam Audience portal) {
        require(portal != Audience.ALL);
        return db.queryForList("""
            SELECT a.id, a.title, a.body, a.title_ta, a.body_ta, a.title_si, a.body_si,
                   a.destination, a.published_at, r.read_at
            FROM pathwise_notifications.announcements a
            LEFT JOIN pathwise_notifications.receipts r ON r.announcement_id=a.id AND r.user_id=?
            WHERE NOT a.withdrawn AND a.audience IN ('ALL', ?)
            ORDER BY a.published_at DESC, a.id
            """, account(principal), portal.name());
    }

    @PostMapping("/api/user/notifications/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markRead(Principal principal, @RequestParam Audience portal, @RequestBody Receipt receipt) {
        require(portal != Audience.ALL && receipt.ids() != null && !receipt.ids().isEmpty());
        // Only acknowledge notices the client actually saw, even when another arrives concurrently.
        UUID userId = account(principal);
        db.update(connection -> {
            var statement = connection.prepareStatement("""
                INSERT INTO pathwise_notifications.receipts(user_id, announcement_id)
                SELECT ?, id FROM pathwise_notifications.announcements
                WHERE NOT withdrawn AND audience IN ('ALL', ?) AND id = ANY (?)
                ON CONFLICT DO NOTHING
                """);
            statement.setObject(1, userId);
            statement.setString(2, portal.name());
            statement.setArray(3, connection.createArrayOf("uuid", receipt.ids().toArray()));
            return statement;
        });
    }

    @GetMapping("/api/admin/announcements")
    public List<java.util.Map<String, Object>> published() {
        return db.queryForList("""
            SELECT id, audience, title, body, published_at FROM pathwise_notifications.announcements
            WHERE NOT withdrawn ORDER BY published_at DESC, id
            """);
    }

    @PostMapping("/api/admin/announcements")
    @ResponseStatus(HttpStatus.CREATED)
    public void publish(Principal principal, @RequestBody Notice notice) {
        require(notice.id() != null && notice.audience() != null && notice.destination() != null);
        require(switch (notice.destination()) {
            case RESULTS, ELIGIBILITY, CUTOFFS -> notice.audience() == Audience.AFTER;
            case COURSES, INTEREST -> notice.audience() == Audience.BEFORE;
            default -> true;
        });
        String title = clean(notice.title(), 120), body = clean(notice.body(), 1000);
        String ta = clean(notice.titleTa(), 120), taBody = clean(notice.bodyTa(), 1000);
        String si = clean(notice.titleSi(), 120), siBody = clean(notice.bodySi(), 1000);
        require(!title.isEmpty() && !body.isEmpty() && ta.isEmpty() == taBody.isEmpty()
                && si.isEmpty() == siBody.isEmpty());
        db.update("""
            INSERT INTO pathwise_notifications.announcements
            (id, audience, destination, title, body, title_ta, body_ta, title_si, body_si, published_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING
            """, notice.id(), notice.audience().name(), notice.destination().name(), title, body,
            ta, taBody, si, siBody, account(principal));
    }

    @DeleteMapping("/api/admin/announcements/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void withdraw(@PathVariable UUID id) {
        db.update("UPDATE pathwise_notifications.announcements SET withdrawn=true WHERE id=?", id);
    }
}
