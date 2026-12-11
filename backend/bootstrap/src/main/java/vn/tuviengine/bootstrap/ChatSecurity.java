package vn.tuviengine.bootstrap;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.net.URI;

@Configuration(proxyBeanMethods = false)
@Profile("storage")
class ChatSecurity {
    @Order(1)
    @Bean
    SecurityFilterChain chatAccess(
            HttpSecurity http, CandidateChat candidates, ObjectProvider<SocialLogin> social)
            throws Exception {
        var authentication =
                new DaoAuthenticationProvider(
                        username -> {
                            var hash =
                                    ChatController.validUsername(username)
                                            ? candidates.password(username)
                                            : null;
                            if (hash == null)
                                throw new UsernameNotFoundException("Invalid account");
                            return User.withUsername(username)
                                    .password(hash)
                                    .authorities("CHAT_USER")
                                    .build();
                        });
        authentication.setPasswordEncoder(CandidateChat.PASSWORDS);
        var configured = social.getIfAvailable();
        if (configured != null) configured.configure(http);
        return http.securityMatcher("/api/v1/chat/**")
                .authenticationProvider(authentication)
                .authorizeHttpRequests(
                        access ->
                                access.requestMatchers(
                                                "/api/v1/chat/csrf",
                                                "/api/v1/chat/register",
                                                "/api/v1/chat/login",
                                                "/api/v1/chat/session",
                                                "/api/v1/chat/providers",
                                                "/api/v1/chat/oauth/start/**",
                                                "/api/v1/chat/oauth/callback/**")
                                        .permitAll()
                                        .anyRequest()
                                        .hasAuthority("CHAT_USER"))
                .exceptionHandling(
                        errors ->
                                errors.authenticationEntryPoint((req, res, e) -> res.setStatus(401))
                                        .accessDeniedHandler((req, res, e) -> res.setStatus(403)))
                .formLogin(
                        login ->
                                login.loginProcessingUrl("/api/v1/chat/login")
                                        .successHandler((req, res, auth) -> res.setStatus(204))
                                        .failureHandler((req, res, e) -> res.setStatus(401)))
                .logout(
                        logout ->
                                logout.logoutUrl("/api/v1/chat/logout")
                                        .logoutSuccessHandler(
                                                (req, res, auth) -> res.setStatus(204)))
                .requestCache(cache -> cache.disable())
                .addFilterBefore(new SocketOrigin(), AuthorizationFilter.class)
                .build();
    }

    private static final class SocketOrigin extends OncePerRequestFilter {
        @Override
        protected void doFilterInternal(
                HttpServletRequest request, HttpServletResponse response, FilterChain chain)
                throws ServletException, IOException {
            if ("/api/v1/chat/socket".equals(request.getRequestURI())) {
                try {
                    var origin = URI.create(request.getHeader("Origin"));
                    if ((!"https".equals(origin.getScheme()) && !"http".equals(origin.getScheme()))
                            || !request.getHeader("Host").equalsIgnoreCase(origin.getAuthority())) {
                        response.setStatus(403);
                        return;
                    }
                } catch (IllegalArgumentException | NullPointerException invalid) {
                    response.setStatus(403);
                    return;
                }
            }
            chain.doFilter(request, response);
        }
    }
}
