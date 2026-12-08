import { describe, expect, it, beforeEach } from "vitest";
import request from "supertest";
import app from "../app.js";

describe("Authentication API", () => {
  let authToken;

  beforeEach(async () => {
    const credentials = {
      email: "ronisore360@gmail.com",
      password: "ronisore",
    };

    await request(app).post("/api/auth/signup").send(credentials);

    const loginUser = await request(app)
      .post("/api/auth/login")
      .send(credentials);

    authToken = loginUser.body.result.token;
  });

  it("Successful creation of account", async () => {
    const res = await request(app).post("/api/auth/signup").send({
      email: "ryzadeang@gmail.com",
      password: "ryzaganda",
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });
  it("Success login", async () => {
    await request(app).post("/api/auth/signup").send({
      email: "ronisore360@gmail.com",
      password: "ronisore",
    });

    const res = await request(app).post("/api/auth/login").send({
      email: "ronisore360@gmail.com",
      password: "ronisore",
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });
  it("current_user returns the logged-in user", async () => {
    const res = await request(app)
      .get("/api/auth/current_user")
      .set("Authorization", `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("ronisore360@gmail.com");
  });
  it.todo("protected routes reject unauthenticated requests");
});
