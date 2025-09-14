package de.sist.csc.web.base;

import de.sist.csc.config.UserGroupConfiguration;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.builders.WebSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configuration.WebSecurityConfigurerAdapter;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.NoOpPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.firewall.FirewalledRequest;
import org.springframework.security.web.firewall.RequestRejectedException;
import org.springframework.security.web.firewall.StrictHttpFirewall;

import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Configuration
@EnableWebSecurity
@Slf4j
public class Security extends WebSecurityConfigurerAdapter {

    private static final int SECONDS_PER_DAY = 60 * 60 * 24;
    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final long LOCKOUT_TIME_MS = 15 * 60 * 1000; // 15 minutes

    @Autowired
    private UserGroupConfiguration userGroupConfiguration;

    private final ConcurrentHashMap<String, AtomicInteger> failedAttempts = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Long> lockedUntil = new ConcurrentHashMap<>();

    @Override
    protected void configure(HttpSecurity http) throws Exception {
        http
                .cors().disable()
                .csrf().disable()
                .authorizeRequests()
                .anyRequest()
                .authenticated()
                .and()
                .httpBasic()
                .and()
                .formLogin()
                .failureHandler(authenticationFailureHandler())
                .and()
                .rememberMe()
                .alwaysRemember(true)
                .key("csc")
                .tokenValiditySeconds(100 * SECONDS_PER_DAY);
    }

    @Override
    public void configure(WebSecurity web) throws Exception {
        super.configure(web);
        web.httpFirewall(new StrictHttpFirewall() {
            @Override
            public FirewalledRequest getFirewalledRequest(HttpServletRequest request) throws RequestRejectedException {
                try {
                    return super.getFirewalledRequest(request);
                } catch (RequestRejectedException e) {
                    log.info("Request rejected by firewall. URL: {}. User agent: {}.", request.getRequestURL(), request.getHeader("User-Agent"));
                    throw e;
                }
            }
        });
    }

    @Bean
    @Override
    public UserDetailsService userDetailsService() {
        List<UserDetails> users = new ArrayList<>();

        for (UserGroupConfiguration.UserGroup group : userGroupConfiguration.getGroups()) {
            for (UserGroupConfiguration.User user : group.getUsers()) {
                users.add(User.builder()
                        .username(user.getUsername().toLowerCase())
                        .password(user.getPassword())
                        .roles("USER")
                        .authorities("GROUP_" + group.getName())
                        .build());
            }
        }

        return new CaseInsensitiveInMemoryUserDetailsManager(users);
    }

    @Bean
    public AuthenticationFailureHandler authenticationFailureHandler() {
        return new BruteForcePreventionHandler();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return NoOpPasswordEncoder.getInstance();
    }

    private boolean isAccountLocked(String username) {
        Long lockoutTime = lockedUntil.get(username);
        if (lockoutTime != null && System.currentTimeMillis() < lockoutTime) {
            return true;
        }
        if (lockoutTime != null && System.currentTimeMillis() >= lockoutTime) {
            lockedUntil.remove(username);
            failedAttempts.remove(username);
        }
        return false;
    }

    private class BruteForcePreventionHandler implements AuthenticationFailureHandler {
        @Override
        public void onAuthenticationFailure(HttpServletRequest request, HttpServletResponse response,
                                            AuthenticationException exception) throws IOException, ServletException {
            String username = request.getParameter("username");
            if (username != null) {
                username = username.toLowerCase();

                AtomicInteger attempts = failedAttempts.computeIfAbsent(username, k -> new AtomicInteger(0));
                int currentAttempts = attempts.incrementAndGet();

                log.warn("Failed login attempt #{} for user: {}", currentAttempts, username);

                if (currentAttempts >= MAX_FAILED_ATTEMPTS) {
                    long lockoutUntil = System.currentTimeMillis() + LOCKOUT_TIME_MS;
                    lockedUntil.put(username, lockoutUntil);
                    log.warn("Account locked for user: {} until {}", username, new java.util.Date(lockoutUntil));
                }
            }

            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Authentication Failed");
        }
    }

    private class CaseInsensitiveInMemoryUserDetailsManager extends InMemoryUserDetailsManager {
        public CaseInsensitiveInMemoryUserDetailsManager(List<UserDetails> users) {
            super(users);
        }

        @Override
        public UserDetails loadUserByUsername(String username) {
            String lowerUsername = username.toLowerCase();

            if (isAccountLocked(lowerUsername)) {
                log.warn("Login attempt for locked account: {}", lowerUsername);
                throw new org.springframework.security.authentication.LockedException("Account is locked due to too many failed attempts");
            }

            return super.loadUserByUsername(lowerUsername);
        }
    }
}
