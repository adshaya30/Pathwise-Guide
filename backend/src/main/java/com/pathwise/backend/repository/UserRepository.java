package com.pathwise.backend.repository;

import com.pathwise.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);

    // PostgreSQL rechecks the condition after concurrent updates to this account.
    @Transactional
    @Modifying
    @Query(value = """
        UPDATE users
        SET guide_history = coalesce(guide_history, 'legacy|') || :feature || '|'
        WHERE email = :email AND id = :account AND role = 'USER' AND account_locked = false
          AND (:everyone = true OR guide_history LIKE 'signup|%')
          AND strpos(coalesce(guide_history, ''), '|' || :feature || '|') = 0
        """, nativeQuery = true)
    int claimGuide(@Param("email") String email, @Param("account") UUID account,
                   @Param("feature") String feature, @Param("everyone") boolean everyone);
}
