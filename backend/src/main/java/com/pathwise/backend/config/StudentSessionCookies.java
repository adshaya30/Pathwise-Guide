package com.pathwise.backend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.session.web.http.CookieSerializer;
import org.springframework.session.web.http.DefaultCookieSerializer;

@Configuration(proxyBeanMethods = false)
public class StudentSessionCookies {
    public static final int WEEK = 7 * 24 * 60 * 60;
    public static final String PERSIST = StudentSessionCookies.class.getName() + ".persist";

    @Bean
    public CookieSerializer cookieSerializer(@Value("${server.servlet.session.cookie.secure:true}") boolean secure) {
        // Only the successful login request can opt in. Never extend a cookie on logout.
        var serializer = new DefaultCookieSerializer() {
            @Override public void writeCookieValue(CookieSerializer.CookieValue value) {
                if (Boolean.TRUE.equals(value.getRequest().getAttribute(PERSIST))
                        && value.getCookieMaxAge() != 0 && !value.getCookieValue().isEmpty()) {
                    value.setCookieMaxAge(WEEK);
                }
                super.writeCookieValue(value);
            }
        };
        serializer.setUseSecureCookie(secure);
        serializer.setUseHttpOnlyCookie(true);
        serializer.setSameSite("Lax");
        serializer.setCookiePath("/");
        return serializer;
    }
}
