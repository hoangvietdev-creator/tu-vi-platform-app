package vn.tuviengine.bootstrap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.RequestAttributeSecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;

@Configuration(proxyBeanMethods = false)
@EnableWebSecurity
class SecurityConfiguration {
    @Bean
    SecurityFilterChain access(HttpSecurity http) throws Exception {
        return http.securityContext(
                        context ->
                                context.securityContextRepository(
                                        new RequestAttributeSecurityContextRepository()))
                .authorizeHttpRequests(
                        auth ->
                                auth.requestMatchers(
                                                HttpMethod.POST,
                                                "/api/v1/internal/diagnostics/checks/**")
                                        .hasAuthority("TEST_OPERATOR")
                                        .requestMatchers("/api/v1/internal/diagnostics/checks/csrf")
                                        .hasAuthority("TEST_OPERATOR")
                                        .requestMatchers(
                                                "/api/testering",
                                                "/api/testering/**",
                                                "/api/v1/internal/diagnostics/**")
                                        .hasAuthority("OBSERVABILITY_VIEWER")
                                        .requestMatchers(
                                                HttpMethod.GET,
                                                "/actuator/health",
                                                "/api/v1/calendar/policy",
                                                "/api/v1/charts/rules",
                                                "/api/v1/charts/optimize",
                                                "/api/v1/charts/research/methods",
                                                "/api/v1/bone-weight/tables",
                                                "/api/v1/chat/session",
                                                "/api/v1/chat/providers")
                                        .permitAll()
                                        .requestMatchers(
                                                HttpMethod.POST,
                                                "/api/v1/calendar/lookup",
                                                "/api/v1/calendar/solar",
                                                "/api/v1/calendar/search",
                                                "/api/v1/calendar/search/export",
                                                "/api/v1/charts/natal",
                                                "/api/v1/charts/research/liu-yao",
                                                "/api/v1/charts/research/batch",
                                                "/api/v1/charts/research/annual-stars",
                                                "/api/v1/charts/search",
                                                "/api/v1/charts/optimize",
                                                "/api/v1/charts/search/export",
                                                "/api/v1/charts/score",
                                                "/api/v1/charts/fortune",
                                                "/api/v1/bazi",
                                                "/api/v1/bone-weight")
                                        .permitAll()
                                        .anyRequest()
                                        .denyAll())
                .csrf(
                        csrf ->
                                csrf.csrfTokenRepository(new CookieCsrfTokenRepository())
                                        .ignoringRequestMatchers(
                                                "/api/v1/calendar/**",
                                                "/api/v1/charts/**",
                                                "/api/v1/bazi",
                                                "/api/v1/bone-weight"))
                .sessionManagement(
                        sessions -> sessions.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .httpBasic(Customizer.withDefaults())
                .build();
    }

    @Bean
    @Profile("!engineering")
    UserDetailsService disabledEngineeringLogin() {
        return new InMemoryUserDetailsManager();
    }

    @Bean
    @Profile("engineering")
    UserDetailsService localEngineeringLogin(
            @Value("${TUVI_ENGINEERING_PASSWORD}") String password) {
        int bytes = password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length;
        if (bytes < 20 || bytes > 72) {
            throw new IllegalArgumentException(
                    "Local engineering credential must be 20–72 UTF-8 bytes");
        }
        String encoded = "{bcrypt}" + new BCryptPasswordEncoder(12).encode(password);
        return new InMemoryUserDetailsManager(
                User.withUsername("engineer")
                        .password(encoded)
                        .authorities("OBSERVABILITY_VIEWER", "TEST_OPERATOR")
                        .build());
    }
}
