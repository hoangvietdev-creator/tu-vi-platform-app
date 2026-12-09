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
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration(proxyBeanMethods = false)
@EnableWebSecurity
class SecurityConfiguration {
    @Bean
    SecurityFilterChain access(HttpSecurity http) throws Exception {
        return http.authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/testering", "/api/testering/**", "/api/v1/internal/diagnostics/**")
                        .hasAuthority("OBSERVABILITY_VIEWER")
                        .requestMatchers(HttpMethod.GET, "/actuator/health", "/api/v1/calendar/policy").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/calendar/lookup", "/api/v1/calendar/solar",
                                "/api/v1/calendar/search").permitAll()
                        .anyRequest().denyAll())
                .csrf(csrf -> csrf.ignoringRequestMatchers("/api/v1/calendar/**"))
                .sessionManagement(sessions -> sessions.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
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
    UserDetailsService localEngineeringLogin(@Value("${TUVI_ENGINEERING_PASSWORD}") String password) {
        int bytes = password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length;
        if (bytes < 20 || bytes > 72) {
            throw new IllegalArgumentException("Local engineering credential must be 20–72 UTF-8 bytes");
        }
        String encoded = "{bcrypt}" + new BCryptPasswordEncoder(12).encode(password);
        return new InMemoryUserDetailsManager(User.withUsername("engineer").password(encoded)
                .authorities("OBSERVABILITY_VIEWER").build());
    }
}
