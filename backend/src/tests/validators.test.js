import { describe, it, expect, afterEach } from "vitest";
import { validateUrl } from "../utils/urlValidator.js";
import { validateAlias } from "../utils/aliasValidator.js";

describe("validateUrl", () => {
  const originalBaseUrl = process.env.BASE_URL;

  afterEach(() => {
    if (originalBaseUrl === undefined) {
      delete process.env.BASE_URL;
    } else {
      process.env.BASE_URL = originalBaseUrl;
    }
  });

  it("allows valid http and https public URLs", () => {
    expect(validateUrl("https://example.com")).toEqual({ valid: true });
    expect(validateUrl("http://example.com/path?a=1")).toEqual({ valid: true });
  });

  it("rejects unsafe protocols like javascript:, data:, and file:", () => {
    expect(validateUrl("javascript:alert(1)")).toMatchObject({ valid: false });
    expect(validateUrl("data:text/html,<script>alert(1)</script>")).toMatchObject({
      valid: false,
    });
    expect(validateUrl("file:///etc/passwd")).toMatchObject({ valid: false });
  });

  it("rejects localhost, loopback, and private network addresses (SSRF guard)", () => {
    expect(validateUrl("http://127.0.0.1:3000")).toMatchObject({ valid: false });
    expect(validateUrl("http://localhost:3000")).toMatchObject({ valid: false });
    expect(validateUrl("http://[::1]:3000")).toMatchObject({ valid: false });
    expect(validateUrl("http://10.0.0.1/admin")).toMatchObject({ valid: false });
    expect(validateUrl("http://172.16.0.1")).toMatchObject({ valid: false });
    expect(validateUrl("http://192.168.1.1")).toMatchObject({ valid: false });
    expect(validateUrl("http://169.254.169.254/latest/meta-data/")).toMatchObject({
      valid: false,
    });
  });

  it("rejects URLs pointing to own shortener domain to prevent redirect loops", () => {
    process.env.BASE_URL = "https://short.example.org";
    expect(validateUrl("https://short.example.org/abc123")).toMatchObject({
      valid: false,
    });
  });
});

describe("validateAlias", () => {
  it("accepts valid alphanumeric aliases", () => {
    expect(validateAlias("ReneTv")).toEqual({ valid: true });
    expect(validateAlias("myLink123")).toEqual({ valid: true });
  });

  it("rejects reserved words case-insensitively", () => {
    expect(validateAlias("api")).toMatchObject({ valid: false });
    expect(validateAlias("ADMIN")).toMatchObject({ valid: false });
    expect(validateAlias("Health")).toMatchObject({ valid: false });
  });

  it("rejects aliases with invalid characters or length", () => {
    expect(validateAlias("ab")).toMatchObject({ valid: false });
    expect(validateAlias("my alias")).toMatchObject({ valid: false });
    expect(validateAlias("my-alias!")).toMatchObject({ valid: false });
  });
});
