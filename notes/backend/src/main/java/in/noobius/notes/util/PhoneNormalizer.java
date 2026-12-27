package in.noobius.notes.util;

import java.util.regex.Pattern;

public final class PhoneNormalizer {

  private static final Pattern DIGITS = Pattern.compile("\\D+");

  private PhoneNormalizer() {}

  /**
   * Stores Indian mobiles as 12-digit strings: 91 + 10 digits. Other inputs must be 10–15 digits
   * after stripping separators.
   */
  public static String normalize(String raw) {
    if (raw == null || raw.isBlank()) {
      throw new IllegalArgumentException("Phone number is required");
    }
    String digits = DIGITS.matcher(raw.trim()).replaceAll("");
    if (digits.length() == 10) {
      digits = "91" + digits;
    }
    if (digits.length() < 10 || digits.length() > 15) {
      throw new IllegalArgumentException("Enter a valid mobile number");
    }
    return digits;
  }

  /** Display-friendly masked phone for responses. */
  public static String mask(String normalized) {
    if (normalized.length() < 4) {
      return "****";
    }
    return "******" + normalized.substring(normalized.length() - 4);
  }
}