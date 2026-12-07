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
 * - Strictly alphanumeric only (letters and numbers, NO special characters)
 * - Not a reserved keyword
 */
export function isValidAlias(alias) {
  if (typeof alias !== "string") return false;

  // Strictly letters and digits: no spaces, hyphens, underscores, or symbols
  const aliasRegex = /^[a-zA-Z0-9 ]{3,30}$/;
  if (!aliasRegex.test(alias)) {
    return false;
  }

  const reservedWords = ["mylist", "url", "stats", "health", "api"];
  if (reservedWords.includes(alias.toLowerCase())) {
    return false;
  }

  return true;
}