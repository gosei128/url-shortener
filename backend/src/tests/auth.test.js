import { describe, it } from "vitest";

describe("Authentication API", () => {
  it.todo("signup creates a user and sets a jwt cookie");
  it.todo("login returns 200 with a valid token");
  it.todo("current_user returns the logged-in user");
  it.todo("protected routes reject unauthenticated requests");
});
