package in.noobius.notes.service;

import in.noobius.notes.domain.UserAccount;
import in.noobius.notes.domain.UserWorkspace;
import in.noobius.notes.repository.UserAccountRepository;
import in.noobius.notes.repository.UserWorkspaceRepository;
import in.noobius.notes.security.JwtService;
import in.noobius.notes.security.SimplyNotesProperties;
import in.noobius.notes.util.PhoneNormalizer;
import in.noobius.notes.web.ConflictException;
import in.noobius.notes.web.UnauthorizedException;
import in.noobius.notes.web.dto.AuthDtos.AuthResponse;
import in.noobius.notes.web.dto.AuthDtos.UserResponse;
import java.time.Instant;
import java.util.HashMap;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

  private final UserAccountRepository users;
  private final UserWorkspaceRepository workspaces;
  private final PasswordEncoder passwordEncoder;
  private final JwtService jwtService;
  private final long expirationSeconds;

  public AuthService(
      UserAccountRepository users,
      UserWorkspaceRepository workspaces,
      PasswordEncoder passwordEncoder,
      JwtService jwtService,
      SimplyNotesProperties properties) {
    this.users = users;
    this.workspaces = workspaces;
    this.passwordEncoder = passwordEncoder;
    this.jwtService = jwtService;
    this.expirationSeconds = properties.jwt().expirationHours() * 3600L;
  }

  @Transactional
  public AuthResponse register(String rawPhone, String password) {
    String phone = PhoneNormalizer.normalize(rawPhone);
    if (users.existsByPhone(phone)) {
      throw new ConflictException("This number is already registered. Try signing in.");
    }
    Instant now = Instant.now();
    UUID id = UUID.randomUUID();
    var user = new UserAccount(id, phone, passwordEncoder.encode(password), now, now);
    users.save(user);
    workspaces.save(new UserWorkspace(id, WorkspaceDefaults.emptyData(), now));
    return tokenResponse(user);
  }

  public AuthResponse login(String rawPhone, String password) {
    String phone = PhoneNormalizer.normalize(rawPhone);
    UserAccount user =
        users
            .findByPhone(phone)
            .orElseThrow(() -> new UnauthorizedException("Wrong phone or password"));
    if (!passwordEncoder.matches(password, user.getPasswordHash())) {
      throw new UnauthorizedException("Wrong phone or password");
    }
    return tokenResponse(user);
  }

  private AuthResponse tokenResponse(UserAccount user) {
    String token = jwtService.issueToken(user.getId(), user.getPhone());
    return new AuthResponse(
        token,
        expirationSeconds,
        new UserResponse(user.getId().toString(), PhoneNormalizer.mask(user.getPhone())));
  }
}