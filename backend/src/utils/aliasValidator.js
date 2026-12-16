export const RESERVED_WORDS = new Set([
  "api",
  "auth",
  "shorten",
  "mylist",
  "url",
  "urls",
  "stats",
  "health",
  "signup",
  "login",
  "logout",
  "current_user",
  "admin",
  "administrator",
  "root",
  "system",
  "dashboard",
  "settings",
  "profile",
  "account",
  "user",
  "users",
  "about",
  "help",
  "support",
  "terms",
  "privacy",
  "docs",
  "swagger",
  "status",
  "metrics",
  "static",
  "assets",
  "public",
  "robots",
  "sitemap",
  "favicon",
]);

const ALIAS_REGEX = /^[a-zA-Z0-9]{3,30}$/;

/**
 * Validates custom alias format and ensures it does not collide with reserved words.
 * - 3 to 30 characters
 * - Strictly alphanumeric only (letters and numbers, no spaces or special characters)
 * - Not in the reserved-word blacklist (case-insensitive)
 * @param {unknown} alias
 * @returns {{ valid: true } | { valid: false, message: string }}
 */
export function validateAlias(alias) {
  if (typeof alias !== "string" || !ALIAS_REGEX.test(alias)) {
    return {
      valid: false,
      message:
        "Invalid alias. Must be 3-30 characters and contain only letters and numbers (no special characters).",
    };
  }

  if (RESERVED_WORDS.has(alias.toLowerCase())) {
    return {
      valid: false,
      message: "This alias is reserved and cannot be used",
    };
  }

  return { valid: true };
}

export function isValidAlias(alias) {
  return validateAlias(alias).valid;
}
