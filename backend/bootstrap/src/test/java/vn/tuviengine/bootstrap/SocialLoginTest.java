package vn.tuviengine.bootstrap;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;

import java.util.List;

class SocialLoginTest {
    @Test
    void buildsBoundAuthorizationWithOnlyAnEnabledProvider() {
        var client =
                ClientRegistration.withRegistrationId("tuvi")
                        .clientId("tuvi")
                        .clientSecret("test")
                        .scope("openid", "profile")
                        .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
                        .redirectUri("https://tuvi.example/api/v1/chat/oauth/callback/tuvi")
                        .authorizationUri("https://sso.example/authorize")
                        .tokenUri("https://sso.example/token")
                        .jwkSetUri("https://sso.example/keys")
                        .build();
        var resolver =
                SocialLogin.resolver(
                        new InMemoryClientRegistrationRepository(client),
                        List.of("google", "apple"));
        var request = new MockHttpServletRequest("GET", "/api/v1/chat/oauth/start/tuvi");
        assertThat(resolver.resolve(request)).isNull();
        request.setParameter("via", "facebook");
        assertThat(resolver.resolve(request)).isNull();
        request.setParameter("via", "apple");
        var authorization = resolver.resolve(request);
        assertThat(authorization.getState()).isNotBlank();
        assertThat(authorization.getRedirectUri())
                .isEqualTo("https://tuvi.example/api/v1/chat/oauth/callback/tuvi");
        assertThat(authorization.getAdditionalParameters())
                .containsEntry("kc_idp_hint", "apple")
                .containsEntry("code_challenge_method", "S256")
                .containsKeys("nonce", "code_challenge");
    }
}
