package com.pathwise.backend.service;

import com.pathwise.backend.entity.User;
import com.pathwise.backend.repository.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class LoginAccounts implements UserDetailsService {
    private final UserRepository users;

    public LoginAccounts(UserRepository users) {
        this.users = users;
    }

    public User requireActive(String email) {
        return users.findByEmail(email)
            .filter(u -> u.getPasswordHash() != null && u.isEmailVerified() && !u.isAccountLocked())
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
