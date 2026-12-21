package com.pathwise.backend.service;

import com.pathwise.backend.entity.User;
import com.pathwise.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class LoginAccounts implements UserDetailsService {
    private final UserRepository users;

    private final boolean studentEmailVerificationRequired;

    public LoginAccounts(UserRepository users,
            @Value("${pathwise.auth.student-email-verification-required:true}") boolean studentEmailVerificationRequired) {
        this.users = users;
        this.studentEmailVerificationRequired = studentEmailVerificationRequired;
    }

    public boolean studentEmailVerificationRequired() {
        return studentEmailVerificationRequired;
    }

    // Keep signup, password login and existing sessions on the same policy.
    // An unverified email must never be treated as verified, even when login is allowed.
    public boolean isActive(User account) {
        return account != null && account.getPasswordHash() != null && !account.isAccountLocked()
            && (account.isEmailVerified()
                || ("USER".equals(account.getRole()) && !studentEmailVerificationRequired));
    }

    public User requireActive(String email) {
        return users.findByEmail(email)
            .filter(this::isActive)
            .orElseThrow(() -> new UsernameNotFoundException("Invalid credentials"));
    }

    @Override
    public UserDetails loadUserByUsername(String email) {
        return principal(requireActive(email));
    }

    public UserDetails principal(User account) {
        return org.springframework.security.core.userdetails.User.withUsername(account.getEmail())
            .password(account.getPasswordHash())
            .roles("ADMIN".equals(account.getRole()) ? "ADMIN" : "USER")
            .build();
    }
}
