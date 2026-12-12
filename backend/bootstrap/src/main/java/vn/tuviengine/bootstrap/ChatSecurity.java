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
    private static final String[] APP_APIS = {
        "/api/v1/calendar/**", "/api/v1/charts/**", "/api/v1/bazi", "/api/v1/bone-weight/**",
    };

    @Order(1)
    @Bean
    SecurityFilterChain chatAccess(
            HttpSecurity http,
            CandidateChat candidates,
            AccountState accounts,
            ObjectProvider<SocialLogin> social)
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
        return http.securityMatcher(
                        request -> {
                            var path = request.getServletPath();
                            return path.startsWith("/api/v1/chat/")
                                    || path.startsWith("/api/v1/calendar/")
                                    || path.startsWith("/api/v1/charts/")
                                    || path.equals("/api/v1/bazi")
                                    || path.equals("/api/v1/bone-weight")
                                    || path.startsWith("/api/v1/bone-weight/");
                        })
                .csrf(csrf -> csrf.ignoringRequestMatchers(APP_APIS))
                .authenticationProvider(authentication)
                .authorizeHttpRequests(
                        access ->
                                access.requestMatchers(
                                                "/api/v1/chat/csrf",
                                                "/api/v1/chat/register",
                                                "/api/v1/chat/login",
                                                "/api/v1/chat/session",
                                                "/api/v1/chat/providers",
                                                "/api/v1/chat/recovery/**",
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
                                        .successHandler(
                                                (req, res, auth) -> {
                                                    if (accounts.start(
                                                            auth.getName(), req.getSession())) {
                                                        res.setStatus(204);
                                                    } else {
                                                        req.getSession().invalidate();
                                                        res.setStatus(401);
                                                    }
                                                })
                                        .failureHandler((req, res, e) -> res.setStatus(401)))
                .logout(
                        logout ->
                                logout.logoutUrl("/api/v1/chat/logout")
                                        .logoutSuccessHandler(
                                                (req, res, auth) -> res.setStatus(204)))
                .requestCache(cache -> cache.disable())
                .addFilterBefore(new SocketOrigin(), AuthorizationFilter.class)
                .addFilterBefore(new CurrentSession(accounts), AuthorizationFilter.class)
                .build();
    }

    private static final class CurrentSession extends OncePerRequestFilter {
        private final AccountState accounts;

        private CurrentSession(AccountState accounts) {
            this.accounts = accounts;
        }

        @Override
        protected void doFilterInternal(
                HttpServletRequest request, HttpServletResponse response, FilterChain chain)
                throws ServletException, IOException {
            var session = request.getSession(false);
            var user = request.getUserPrincipal();
            if (user != null && !accounts.current(user.getName(), session)) {
                if (session != null) session.invalidate();
                org.springframework.security.core.context.SecurityContextHolder.clearContext();
                if ("/api/v1/chat/session".equals(request.getServletPath())) {
                    response.setHeader("Cache-Control", "no-store");
                    response.setStatus(204);
                } else {
                    response.setStatus(401);
                }
                return;
            }
            chain.doFilter(request, response);
        }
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
