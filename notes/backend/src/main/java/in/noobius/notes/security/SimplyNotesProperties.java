package in.noobius.notes.security;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "simply-notes")
public record SimplyNotesProperties(JwtProperties jwt, CorsProperties cors) {

  public record JwtProperties(String secret, int expirationHours) {}

  public record CorsProperties(List<String> allowedOrigins) {}
}