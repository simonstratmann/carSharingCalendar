package de.sist.csc.web.base;

import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.builders.WebSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configuration.WebSecurityConfigurerAdapter;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.NoOpPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.firewall.FirewalledRequest;
import org.springframework.security.web.firewall.RequestRejectedException;
import org.springframework.security.web.firewall.StrictHttpFirewall;

import javax.servlet.http.HttpServletRequest;

@Configuration
@EnableWebSecurity
@Slf4j
public class Security extends WebSecurityConfigurerAdapter {

    private static final int SECONDS_PER_DAY = 60 * 60 * 24;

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
        return new InMemoryUserDetailsManager(
                User.builder()
                        .username("REDACTED")
                        .password("REDACTED")
                        .roles("USER")
                        .build(),
                User.builder()
                        .username("REDACTED")
                        .password("REDACTED")
                        .roles("USER")
                        .build()
                , User.builder()
                .username("REDACTED")
                .password("REDACTED")
                .roles("USER")
                .build()
        );
    }


    @Bean
    public PasswordEncoder passwordEncoder() {
        return NoOpPasswordEncoder.getInstance();
    }
}
