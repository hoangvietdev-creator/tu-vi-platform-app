package vn.tuviengine.bootstrap;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.ClientRegistrations;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.HttpSessionOAuth2AuthorizedClientRepository;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestCustomizers;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;

import java.net.URI;
import java.util.Arrays;
import java.util.List;

@Configuration(proxyBeanMethods = false)
@Profile("storage")
@ConditionalOnProperty(name = "TUVI_OIDC_ENABLED", havingValue = "true")
class SocialLogin {
    private static final String START = "/api/v1/chat/oauth/start";
    private static final String CALLBACK = "/api/v1/chat/oauth/callback";
    private static final String CLIENT = "tuvi";
    private final List<String> providers;
    private final ClientRegistration registration;
    private final CandidateChat candidates;

    SocialLogin(
            CandidateChat candidates,
            @Value("${TUVI_OIDC_ISSUER}") String issuer,
            @Value("${TUVI_OIDC_CLIENT_ID}") String clientId,
            @Value("${TUVI_OIDC_CLIENT_SECRET}") String clientSecret,
            @Value("${TUVI_OIDC_CALLBACK_URL}") String callback,
            @Value("${TUVI_OIDC_PROVIDERS:google,apple,facebook}") String providers) {
        this.candidates = candidates;
        this.providers =
                Arrays.stream(providers.split(","))
                        .map(String::strip)
                        .filter(List.of("google", "apple", "facebook")::contains)
                        .distinct()
                        .toList();
        validateHttps(issuer);
        validateHttps(callback);
        if (!URI.create(callback).getPath().equals(CALLBACK + "/" + CLIENT)
                || clientId.isBlank()
                || clientSecret.isBlank()
                || this.providers.isEmpty()) {
            throw new IllegalArgumentException("Invalid TuVi OIDC client configuration");
        }
        registration =
                ClientRegistrations.fromIssuerLocation(issuer)
                        .registrationId(CLIENT)
                        .clientId(clientId)
                        .clientSecret(clientSecret)
                        .redirectUri(callback)
                        .scope("openid", "profile")
                        .build();
    }

    private static void validateHttps(String value) {
        var uri = URI.create(value);
        if (!"https".equals(uri.getScheme())
                || uri.getHost() == null
                || uri.getUserInfo() != null
                || uri.getQuery() != null
                || uri.getFragment() != null) {
            throw new IllegalArgumentException("TuVi OIDC addresses require HTTPS");
        }
    }

    List<String> providers() {
        return providers;
    }

    static OAuth2AuthorizationRequestResolver resolver(
            ClientRegistrationRepository clients, List<String> providers) {
        var delegate = new DefaultOAuth2AuthorizationRequestResolver(clients, START);
        delegate.setAuthorizationRequestCustomizer(
                OAuth2AuthorizationRequestCustomizers.withPkce());
        return new OAuth2AuthorizationRequestResolver() {
            @Override
            public OAuth2AuthorizationRequest resolve(HttpServletRequest request) {
                return hint(request, delegate.resolve(request));
            }

            @Override
            public OAuth2AuthorizationRequest resolve(
                    HttpServletRequest request, String registrationId) {
                return hint(request, delegate.resolve(request, registrationId));
            }

            private OAuth2AuthorizationRequest hint(
                    HttpServletRequest request, OAuth2AuthorizationRequest resolved) {
                var provider = request.getParameter("via");
                if (resolved == null || provider == null || !providers.contains(provider))
                    return null;
                return OAuth2AuthorizationRequest.from(resolved)
                        .additionalParameters(values -> values.put("kc_idp_hint", provider))
                        .build();
            }
        };
    }

    void configure(HttpSecurity http) throws Exception {
        var clients = new InMemoryClientRegistrationRepository(registration);
        var resolver = resolver(clients, providers);
        var tokens = new HttpSessionOAuth2AuthorizedClientRepository();
        var contexts = new HttpSessionSecurityContextRepository();
        http.oauth2Login(
                oauth ->
                        oauth.clientRegistrationRepository(clients)
                                .authorizedClientRepository(tokens)
                                .authorizationEndpoint(
                                        endpoint ->
                                                endpoint.baseUri(START)
                                                        .authorizationRequestResolver(resolver))
                                .redirectionEndpoint(endpoint -> endpoint.baseUri(CALLBACK + "/*"))
                                .successHandler(
                                        (request, response, authentication) -> {
                                            tokens.removeAuthorizedClient(
                                                    CLIENT, authentication, request, response);
                                            if (!(authentication.getPrincipal()
                                                    instanceof OidcUser user)) {
                                                response.setStatus(
                                                        HttpServletResponse.SC_UNAUTHORIZED);
                                                return;
                                            }
                                            String username =
                                                    candidates.socialAccount(
                                                            user.getIssuer().toString(),
                                                            user.getSubject(),
                                                            user.getFullName());
                                            var context =
                                                    SecurityContextHolder.createEmptyContext();
                                            context.setAuthentication(
                                                    UsernamePasswordAuthenticationToken
                                                            .authenticated(
                                                                    username,
                                                                    null,
                                                                    AuthorityUtils
                                                                            .createAuthorityList(
                                                                                    "CHAT_USER")));
                                            SecurityContextHolder.setContext(context);
                                            contexts.saveContext(context, request, response);
                                            response.sendRedirect("/tai-khoan");
                                        })
                                .failureHandler(
                                        (request, response, failure) ->
                                                response.sendRedirect("/tai-khoan?login=failed")));
    }
}
