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
});
