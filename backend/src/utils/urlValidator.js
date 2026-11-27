export function isValidUrl(url) {
  try {
    const parseUrl = new URL(url);
    return parseUrl.protocol === "https:" || parseUrl.protocol === "http:";
  } catch (e) {
    return false;
  }
}

/**
 * Validates custom alias:
 * - 3 to 30 characters
 * - Only alphanumeric, hyphen, and underscore (a-z, A-Z, 0-9, -, _)
 * - Not a reserved keyword
 */
export function isValidAlias(alias) {
  if (typeof alias !== "string") return false;

  const aliasRegex = /^[a-zA-Z0-9_-]{3,30}$/;
  if (!aliasRegex.test(alias)) {
    return false;
  }

  const reservedWords = ["mylist", "url", "stats", "health", "api"];
  if (reservedWords.includes(alias.toLowerCase())) {
    return false;
  }

  return true;
}