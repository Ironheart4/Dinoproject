import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";

let app: typeof import("../app").app;

beforeAll(async () => {
  // Keep the general limiter out of the way; this test targets the auth limiter.
  process.env.RATE_LIMIT_MAX_REQUESTS = "1000";
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_ANON_KEY = "test-anon-key";
  ({ app } = await import("../app"));
});

describe("trust proxy", () => {
  it("trusts exactly one proxy hop", () => {
    expect(app.get("trust proxy")).toBe(1);
  });

  it("rate limits each forwarded client separately", async () => {
    const attempt = (ip: string) =>
      request(app)
        .post("/api/auth/login")
        .set("X-Forwarded-For", ip)
        .send({});

    // Ten invalid attempts reach validation (400), then the client is limited.
    for (let i = 0; i < 10; i += 1) {
      expect((await attempt("203.0.113.10")).status).toBe(400);
    }
    expect((await attempt("203.0.113.10")).status).toBe(429);

    // A different forwarded client must still have its own bucket.
    expect((await attempt("203.0.113.11")).status).toBe(400);
  });
});
