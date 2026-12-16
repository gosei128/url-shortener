import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../app.js";

describe("URL Shortener API", () => {
  it("creates a url with a valid alias", async () => {
    const res = await request(app).post("/api/shorten/url").send({
      alias: "ReneTv",
      url: "https://www.youtube.com/watch?v=sJ4VJWycX9M",
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.result.shortUrl).toBe(
      "http://localhost:3000/api/shorten/url/ReneTv",
    );
  });

  it("should reject if the url is empty", async () => {
    const res = await request(app).post("/api/shorten/url").send({
      alias: "Another one",
      url: "",
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("rejects SSRF and unsafe protocol URLs", async () => {
    const ssrfRes = await request(app).post("/api/shorten/url").send({
      url: "http://127.0.0.1:3000/api/health",
    });
    expect(ssrfRes.status).toBe(400);
    expect(ssrfRes.body.success).toBe(false);

    const xssRes = await request(app).post("/api/shorten/url").send({
      url: "javascript:alert(1)",
    });
    expect(xssRes.status).toBe(400);
    expect(xssRes.body.success).toBe(false);
  });

  it("rejects reserved aliases case-insensitively", async () => {
    const res = await request(app).post("/api/shorten/url").send({
      alias: "ADMIN",
      url: "https://example.com",
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("sets security headers via helmet and CORS headers for allowed origin", async () => {
    const res = await request(app)
      .get("/api/health")
      .set("Origin", "http://localhost:5173");

    expect(res.status).toBe(200);
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173",
    );
  });
});
