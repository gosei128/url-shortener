import "dotenv/config";
import mongoose from "mongoose";
import { beforeAll, afterAll, beforeEach } from "vitest";

const baseUri = process.env.MONGODB_URI;
if (!baseUri) {
  throw new Error("MONGODB_URI is not set (backend/.env)");
}

// Force a *_test database so a stray drop/delete can never hit dev data.
function testDatabaseUri(uri) {
  const parsed = new URL(uri);
  if (!parsed.pathname.endsWith("_test")) {
    parsed.pathname = `${parsed.pathname}_test`;
  }
  return parsed.toString();
}

beforeAll(async () => {
  await mongoose.connect(testDatabaseUri(baseUri));
});

beforeEach(async () => {
  // Clean slate for every test, but keep indexes intact.
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
});
