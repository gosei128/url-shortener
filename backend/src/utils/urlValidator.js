import net from "node:net";

function getShortenerHost() {
  const baseUrl = process.env.BASE_URL;
  if (!baseUrl) return null;
  try {
    return new URL(baseUrl).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function isPrivateIpv4Octets(a, b) {
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isPrivateOrReservedIp(host) {
  const cleanIp = host.split("%")[0].toLowerCase();
  const ipVersion = net.isIP(cleanIp);

  if (ipVersion === 4) {
    const [a, b] = cleanIp.split(".").map(Number);
    return isPrivateIpv4Octets(a, b);
  }

  if (ipVersion === 6) {
    if (cleanIp === "::" || cleanIp === "::1") return true;

    if (cleanIp.startsWith("::ffff:")) {
      const rest = cleanIp.slice("::ffff:".length);
      if (net.isIPv4(rest)) {
        const [a, b] = rest.split(".").map(Number);
        return isPrivateIpv4Octets(a, b);
      }
      if (/^[0-9a-f]{1,4}:[0-9a-f]{1,4}$/.test(rest)) {
        const [hiHex, loHex] = rest.split(":");
        const hi = Number.parseInt(hiHex, 16);
        const a = (hi >> 8) & 0xff;
        const b = hi & 0xff;
        return isPrivateIpv4Octets(a, b);
      }
    }

    if (/^(fc|fd)[0-9a-f]{2}:/.test(cleanIp)) return true; // ULA fc00::/7
    if (/^fe[89ab][0-9a-f]:/.test(cleanIp)) return true; // Link-local fe80::/10
    if (/^ff[0-9a-f]{2}:/.test(cleanIp)) return true; // Multicast ff00::/8
  }

  return false;
}

function isBlockedHostname(host) {
  if (
    host === "localhost" ||
    host === "localhost.localdomain" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }

  const shortenerHost = getShortenerHost();
  if (shortenerHost && host === shortenerHost) {
    return true;
  }

  return isPrivateOrReservedIp(host);
}

/**
 * Validates a destination URL and guards against SSRF and redirect loops.
 * @param {unknown} url
 * @returns {{ valid: true } | { valid: false, message: string }}
 */
export function validateUrl(url) {
  if (typeof url !== "string" || url.trim().length === 0) {
    return { valid: false, message: "url is required" };
  }

  let parsed;
  try {
    parsed = new URL(url.trim());
  } catch {
    return { valid: false, message: "Invalid URL format" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      valid: false,
      message: "URL must use http or https protocol",
    };
  }

  const rawHost = parsed.hostname.toLowerCase();
  const host =
    rawHost.startsWith("[") && rawHost.endsWith("]")
      ? rawHost.slice(1, -1)
      : rawHost;

  if (!host || isBlockedHostname(host)) {
    return {
      valid: false,
      message: "Destination URL host is not allowed",
    };
  }

  return { valid: true };
}

export function isValidUrl(url) {
  return validateUrl(url).valid;
}
