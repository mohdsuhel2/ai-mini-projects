package in.noobius.notes.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

  private AuthDtos() {}

  public record RegisterRequest(
      @NotBlank(message = "Phone is required") String phone,
      @NotBlank(message = "Password is required") @Size(min = 8, message = "Use at least 8 characters")
          String password) {}

  public record LoginRequest(
      @NotBlank String phone,
      @NotBlank String password) {}

  public record AuthResponse(String accessToken, long expiresInSeconds, UserResponse user) {}

  public record UserResponse(String id, String phoneMasked) {}
}