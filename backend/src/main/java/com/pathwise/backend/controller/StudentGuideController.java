package com.pathwise.backend.controller;

import com.pathwise.backend.repository.UserRepository;
import com.pathwise.backend.service.StudentGuides;
import java.security.Principal;
import java.util.Map;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/user/guides")
public class StudentGuideController {
    private final UserRepository users;

    public StudentGuideController(UserRepository users) {
        this.users = users;
    }

    // The account ID guards against a stale tab after another user signs in.
    // The session principal, never the supplied ID alone, authorizes this update.
    @PostMapping("/{feature}")
    public Map<String, Boolean> claim(@PathVariable("feature") String feature,
                                      @RequestParam("account") UUID account, Principal principal) {
        boolean show = StudentGuides.known(feature) && users.claimGuide(
            principal.getName(), account, feature, StudentGuides.forEveryone(feature)) == 1;
        return Map.of("show", show);
    }
}
