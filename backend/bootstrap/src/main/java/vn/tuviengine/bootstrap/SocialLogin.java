package vn.tuviengine.bootstrap;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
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
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@Configuration(proxyBeanMethods = false)
@Profile("storage")
class SocialLogin {
    private static final String START = "/api/v1/chat/oauth/start";
    private static final String CALLBACK = "/api/v1/chat/oauth/callback";
    private static final String CLIENT = "tuvi";
    private final List<String> providers;
    private final List<ClientRegistration> registrations = new ArrayList<>();
    private final boolean directGoogle;
    private final AccountState accounts;
    private final CandidateChat candidates;

    SocialLogin(
            CandidateChat candidates,
            AccountState accounts,
            @Value("${TUVI_OIDC_ENABLED:false}") boolean broker,
            @Value("${TUVI_OIDC_ISSUER:}") String issuer,
            @Value("${TUVI_OIDC_CLIENT_ID:}") String clientId,
            @Value("${TUVI_OIDC_CLIENT_SECRET:}") String clientSecret,
            @Value("${TUVI_OIDC_CALLBACK_URL:}") String callback,
            @Value("${TUVI_OIDC_PROVIDERS:google,apple,facebook}") String providerNames,
            @Value("${TUVI_GOOGLE_CLIENT_ID:}") String googleId,
            @Value("${TUVI_GOOGLE_CLIENT_SECRET:}") String googleSecret,
            @Value("${TUVI_GOOGLE_CALLBACK_URL:}") String googleCallback,
            @Value("${server.servlet.session.cookie.secure:false}") boolean secureCookies) {
        this.candidates = candidates;
        this.accounts = accounts;
        directGoogle = !googleId.isBlank();
        if ((broker || directGoogle) && !secureCookies) {
            throw new IllegalArgumentException("OIDC requires secure HTTPS session cookies");
        }
        var names = new ArrayList<String>();
        if (broker) {
            names.addAll(
                    Arrays.stream(providerNames.split(","))
                            .map(String::strip)
                            .filter(List.of("google", "apple", "facebook")::contains)
                            .distinct()
                            .toList());
            validateHttps(issuer);
            validateCallback(callback, CLIENT, clientId, clientSecret);
            if (names.isEmpty())
                throw new IllegalArgumentException("Set at least one OIDC broker provider");
            registrations.add(
                    ClientRegistrations.fromIssuerLocation(issuer)
                            .registrationId(CLIENT)
                            .clientId(clientId)
                            .clientSecret(clientSecret)
                            .redirectUri(callback)
                            .scope("openid", "profile")
                            .build());
        }
        if (directGoogle) {
            validateCallback(googleCallback, "google", googleId, googleSecret);
            registrations.add(
                    CommonOAuth2Provider.GOOGLE
                            .getBuilder("google")
                            .clientId(googleId)
                            .clientSecret(googleSecret)
                            .redirectUri(googleCallback)
                            .issuerUri("https://accounts.google.com")
                            .scope("openid", "profile")
                            .build());
            if (!names.contains("google")) names.add("google");
        }
        providers = List.copyOf(names);
    }

    private static void validateCallback(
            String callback, String registration, String id, String secret) {
        validateHttps(callback);
        if (!URI.create(callback).getPath().equals(CALLBACK + "/" + registration)
                || id.isBlank()
                || secret.isBlank()) {
            throw new IllegalArgumentException("Invalid TuVi OIDC client configuration");
        }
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
        if (registrations.isEmpty()) return;
        var clients = new InMemoryClientRegistrationRepository(registrations);
        var brokerResolver = resolver(clients, providers);
        var googleResolver = new DefaultOAuth2AuthorizationRequestResolver(clients, START);
        googleResolver.setAuthorizationRequestCustomizer(
                OAuth2AuthorizationRequestCustomizers.withPkce());
        OAuth2AuthorizationRequestResolver resolver =
                new OAuth2AuthorizationRequestResolver() {
                    @Override
                    public OAuth2AuthorizationRequest resolve(HttpServletRequest request) {
                        if (!request.getServletPath().equals(START + "/" + CLIENT)) return null;
                        return resolve(request, CLIENT);
                    }

                    @Override
                    public OAuth2AuthorizationRequest resolve(
                            HttpServletRequest request, String id) {
                        if (directGoogle && "google".equals(request.getParameter("via"))) {
                            return googleResolver.resolve(request, "google");
                        }
                        return clients.findByRegistrationId(CLIENT) == null
                                ? null
                                : brokerResolver.resolve(request, id);
                    }
                };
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
                                            if (authentication
                                                    instanceof
                                                    org.springframework.security.oauth2.client
                                                                    .authentication
                                                                    .OAuth2AuthenticationToken
                                                            oauthToken) {
                                                tokens.removeAuthorizedClient(
                                                        oauthToken
                                                                .getAuthorizedClientRegistrationId(),
                                                        authentication,
                                                        request,
                                                        response);
                                            }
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
                                            if (!accounts.start(username, request.getSession())) {
                                                SecurityContextHolder.clearContext();
                                                request.getSession().invalidate();
                                                response.sendRedirect("/dang-nhap?login=failed");
                                                return;
                                            }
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
                                            response.sendRedirect("/");
                                        })
                                .failureHandler(
                                        (request, response, failure) ->
                                                response.sendRedirect("/dang-nhap?login=failed")));
    }
}
