package in.noobius.notes.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

  private final SecretKey key;
  private final long expirationSeconds;

  public JwtService(SimplyNotesProperties properties) {
    String secret = properties.jwt().secret();
    if (secret == null || secret.length() < 32) {
      throw new IllegalStateException("SIMPLY_NOTES_JWT_SECRET must be at least 32 characters");
    }
    this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    this.expirationSeconds = properties.jwt().expirationHours() * 3600L;
  }

  public String issueToken(UUID userId, String phone) {
    Instant now = Instant.now();
  return Jwts.builder()
        .subject(userId.toString())
        .claim("phone", phone)
        .issuedAt(Date.from(now))
        .expiration(Date.from(now.plusSeconds(expirationSeconds)))
        .signWith(key)
        .compact();
  }

  public UUID parseUserId(String token) {
    Claims claims =
        Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    return UUID.fromString(claims.getSubject());
  }
}