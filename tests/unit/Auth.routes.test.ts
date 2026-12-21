import express, { type RequestHandler } from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { BadRequestError, UnauthorizedError } from "../../core/errors";
import type { AuthProvider } from "../../infrastructure/auth/AuthProvider";
import type { StorageProvider } from "../../infrastructure/storage/StorageProvider";
import { createAuthMiddleware } from "../../middleware/auth";
import { errorHandler } from "../../middleware/errorHandler";
import { createAuthRouter } from "../../modules/auth/Auth.routes";

const pass: RequestHandler = (_req, _res, next) => next();

function provider(overrides: Partial<AuthProvider> = {}): AuthProvider {
  return {
    signUp: vi.fn().mockResolvedValue({ userId: "u1", email: "a@b.c" }),
    signIn: vi.fn().mockResolvedValue({ userId: "u1", email: "a@b.c", nameFromMetadata: "Ayo", accessToken: "at", refreshToken: "rt" }),
    refresh: vi.fn().mockResolvedValue({ accessToken: "at2", refreshToken: "rt2" }),
    getUser: vi.fn().mockResolvedValue({ id: "u1", email: "a@b.c", name: "Ayo" }),
    userExists: vi.fn().mockResolvedValue(false),
    deleteUser: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function storageProvider(): StorageProvider {
  return {
    uploadPublicImage: vi.fn(),
    removeObject: vi.fn().mockResolvedValue(undefined),
    publicUrlToObjectPath: vi.fn().mockReturnValue("u1/avatar.png"),
  };
}

function buildApp(
  prisma: unknown,
  authProvider: AuthProvider = provider(),
  authLimiter: RequestHandler = pass,
  storage: StorageProvider = storageProvider(),
  authMiddleware?: RequestHandler,
) {
  const getPrisma = () => prisma as never;
  const app = express();
  app.use(express.json());
  app.use(
    createAuthRouter({
      getPrisma,
      authProvider,
      storageProvider: storage,
      authLimiter,
      authMiddleware:
        authMiddleware ??
        createAuthMiddleware(authProvider, {
          findOrCreateUser: async (data) =>
            ({ ...data, createdAt: new Date(), bio: null, profilePic: null }) as never,
        }),
    }),
  );
  app.use(errorHandler);
  return app;
}

describe("auth routes: validation (legacy messages)", () => {
  const app = buildApp({});

  it("register requires name, email and password", async () => {
    const res = await request(app).post("/api/auth/register").send({ email: "a@b.c" });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "name, email, password required" });
  });

  it("register checks password length, then email format", async () => {
    const short = await request(app).post("/api/auth/register").send({ name: "A", email: "a@b.c", password: "123" });
    expect(short.body).toEqual({ error: "Password must be at least 6 characters" });
    const badEmail = await request(app).post("/api/auth/register").send({ name: "A", email: "nope", password: "secret1" });
    expect(badEmail.body).toEqual({ error: "Invalid email format" });
  });

  it("register rejects non-string input instead of crashing", async () => {
    const res = await request(app).post("/api/auth/register").send({ name: 1, email: {}, password: [] });
    expect(res.status).toBe(400);
  });

  it("login and refresh require their fields", async () => {
    expect((await request(app).post("/api/auth/login").send({ email: "a@b.c" })).body).toEqual({
      error: "email and password required",
    });
    expect((await request(app).post("/api/auth/refresh").send({})).body).toEqual({
      error: "Refresh token required",
    });
  });

  it("rejects malformed CAPTCHA tokens", async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "a@b.c", password: "secret1", captchaToken: " " });
    const signup = await request(app)
      .post("/api/auth/register")
      .send({ name: "A", email: "a@b.c", password: "secret1", captchaToken: "x".repeat(2049) });

    expect(login.status).toBe(400);
    expect(login.body).toEqual({ error: "Invalid CAPTCHA token" });
    expect(signup.status).toBe(400);
    expect(signup.body).toEqual({ error: "Invalid CAPTCHA token" });
  });

  it("works without a JSON body (no crash)", async () => {
    const res = await request(app).post("/api/auth/login");
    expect(res.status).toBe(400);
  });
});

describe("auth routes: flows", () => {
  it("registers a user and returns 201", async () => {
    const up = provider();
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockImplementation(async ({ data }) => data),
      },
    };
    const res = await request(buildApp(prisma, up)).post("/api/auth/register").send({
      name: "Ayo",
      email: "a@b.c",
      password: "secret1",
      captchaToken: "signup-token",
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ id: "u1", name: "Ayo", email: "a@b.c" });
    expect(up.signUp).toHaveBeenCalledWith(
      expect.objectContaining({ captchaToken: "signup-token" }),
    );
  });

  it("reuses the trigger-created profile instead of failing on a duplicate insert", async () => {
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: "u1", name: "Existing", role: "admin" }),
        create: vi.fn(),
      },
    };
    const res = await request(buildApp(prisma)).post("/api/auth/register").send({ name: "Ayo", email: "a@b.c", password: "secret1" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ id: "u1", name: "Existing", email: "a@b.c" });
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it("registers from an existing browser session without a second Supabase sign-up", async () => {
    const up = provider({
      getUser: vi.fn().mockResolvedValue({ id: "u2", email: "verified@b.c" }),
    });
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: "u2", name: "Existing", role: "user" }),
      },
    };

    const res = await request(buildApp(prisma, up))
      .post("/api/auth/register")
      .set("Authorization", "Bearer access-token")
      .send({ name: "Ayo", email: "form@b.c", password: "secret1" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ id: "u2", email: "verified@b.c" });
    expect(up.signUp).not.toHaveBeenCalled();
  });

  it("surfaces provider errors with their status", async () => {
    const up = provider({ signUp: vi.fn().mockRejectedValue(new BadRequestError("User already registered")) });
    const res = await request(buildApp({}, up)).post("/api/auth/register").send({ name: "A", email: "a@b.c", password: "secret1" });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "User already registered" });

    const bad = provider({ signIn: vi.fn().mockRejectedValue(new UnauthorizedError("Invalid credentials")) });
    const login = await request(buildApp({}, bad)).post("/api/auth/login").send({ email: "a@b.c", password: "x" });
    expect(login.status).toBe(401);
    expect(login.body).toEqual({ error: "Invalid credentials" });
  });

  it("logs in and returns tokens and the user", async () => {
    const up = provider();
    const prisma = {
      user: { findUnique: vi.fn().mockResolvedValue({ id: "u1", name: "Ayo", role: "user" }) },
    };
    const res = await request(buildApp(prisma, up)).post("/api/auth/login").send({
      email: "a@b.c",
      password: "x",
      captchaToken: "login-token",
    });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      token: "at",
      refreshToken: "rt",
      user: { id: "u1", name: "Ayo", email: "a@b.c", role: "user" },
    });
    expect(up.signIn).toHaveBeenCalledWith("a@b.c", "x", "login-token");
  });

  it("refreshes a session and logs out", async () => {
    const app = buildApp({});
    expect((await request(app).post("/api/auth/refresh").send({ refreshToken: "rt" })).body).toEqual({
      token: "at2",
      refreshToken: "rt2",
    });
    const out = await request(app).post("/api/auth/logout").set("Authorization", "Bearer tok");
    expect(out.body).toEqual({ message: "Logged out successfully" });
  });

  it("applies the auth rate limiter to register and login", async () => {
    const limited: RequestHandler = (_req, res) => {
      res.status(429).json({ error: "Too many authentication attempts, please try again later." });
    };
    const app = buildApp({}, provider(), limited);
    expect((await request(app).post("/api/auth/register").send({})).status).toBe(429);
    expect((await request(app).post("/api/auth/login").send({})).status).toBe(429);
  });
});

describe("auth middleware via GET /api/auth/me", () => {
  it("rejects a missing or invalid token", async () => {
    expect((await request(buildApp({})).get("/api/auth/me")).body).toEqual({ error: "No token provided" });

    const none = provider({ getUser: vi.fn().mockResolvedValue(null) });
    const res = await request(buildApp({}, none)).get("/api/auth/me").set("Authorization", "Bearer bad");
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Invalid token" });

    const boom = provider({ getUser: vi.fn().mockRejectedValue(new Error("network")) });
    const err = await request(buildApp({}, boom)).get("/api/auth/me").set("Authorization", "Bearer x");
    expect(err.status).toBe(401);
  });

  it("returns the profile for a valid token and 404 if the row is missing", async () => {
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: "u1", name: "Ayo", role: "admin", createdAt: new Date("2026-01-01"), subscription: null,
        }),
      },
    };
    const res = await request(buildApp(prisma)).get("/api/auth/me").set("Authorization", "Bearer good");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: "u1", role: "admin", email: "a@b.c", subscription: null });

    const missing = { user: { findUnique: vi.fn().mockResolvedValue(null) } };
    const nf = await request(buildApp(missing)).get("/api/auth/me").set("Authorization", "Bearer good");
    expect(nf.status).toBe(404);
  });

  it("returns 503 when the profile lookup fails", async () => {
    const failing = createAuthMiddleware(provider(), { findOrCreateUser: vi.fn().mockRejectedValue(new Error("db")) });
    const app = express();
    app.get("/x", failing, (_req, res) => {
      res.json({ ok: true });
    });
    const res = await request(app).get("/x").set("Authorization", "Bearer good");
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ error: "User profile service unavailable" });
  });

  it("rejects a deleted tombstone on normal routes without restoring its name or consent", async () => {
    const deletedProvider = provider({
      getUser: vi.fn().mockResolvedValue({
        id: "u1",
        email: "a@b.c",
        name: "Ayo",
        privacyMetadata: {
          privacyNoticeVersion: "2026-12-18",
          privacyAcknowledged: true,
          marketingConsent: true,
        },
      }),
    });
    const store = {
      findOrCreateUser: vi.fn().mockResolvedValue({ id: "u1", name: null, role: "deleted" }),
      backfillMissingName: vi.fn(),
      recordMetadataConsentIfMissing: vi.fn(),
    };
    const mw = createAuthMiddleware(deletedProvider, store);
    const app = express();
    app.get("/x", mw, (_req, res) => {
      res.json({ ok: true });
    });

    const res = await request(app).get("/x").set("Authorization", "Bearer good");
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Account has been deleted" });
    expect(store.backfillMissingName).not.toHaveBeenCalled();
    expect(store.recordMetadataConsentIfMissing).not.toHaveBeenCalled();
  });
});

describe("DELETE /api/auth/account", () => {
  function transactionClient() {
    return {
      forumPost: {
        findMany: vi.fn().mockResolvedValue([]),
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
        update: vi.fn(),
      },
      forumReply: {
        findMany: vi.fn().mockResolvedValue([]),
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
        count: vi.fn().mockResolvedValue(0),
      },
      score: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
      favorite: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
      privacyConsent: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
      payPalOrder: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
      subscription: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
      user: {
        update: vi.fn().mockResolvedValue({}),
      },
      $queryRaw: vi.fn().mockResolvedValue([]),
    };
  }

  function prismaForUser(user: Record<string, unknown> | null) {
    const tx = transactionClient();
    return {
      tx,
      prisma: {
        user: {
          findUnique: vi.fn().mockResolvedValue(user),
          update: vi.fn().mockResolvedValue({}),
        },
        $transaction: vi.fn().mockImplementation(async (callback: (client: typeof tx) => Promise<unknown>) =>
          callback(tx),
        ),
      },
    };
  }

  const profile = {
    id: "u1",
    name: "Ayo",
    bio: null,
    profilePic: null,
    role: "user",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    subscription: null,
  };

  it("requires authentication", async () => {
    const res = await request(buildApp({})).delete("/api/auth/account");
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "No token provided" });
  });

  it("deletes the authenticated user and returns the success message", async () => {
    const authProvider = provider();
    const { prisma, tx } = prismaForUser(profile);
    const res = await request(buildApp(prisma, authProvider))
      .delete("/api/auth/account")
      .set("Authorization", "Bearer good");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: "Account deleted successfully" });
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { name: null, bio: null, role: "deleted" },
    });
    expect(authProvider.deleteUser).toHaveBeenCalledWith("u1");
    expect(authProvider.userExists).toHaveBeenCalledWith("u1");
  });

  it("returns 400 with the cancellation message for an active paid subscription", async () => {
    const authProvider = provider();
    const { prisma, tx } = prismaForUser({
      ...profile,
      subscription: {
        plan: "premium",
        status: "active",
        endDate: new Date(Date.now() + 60_000),
      },
    });
    const res = await request(buildApp(prisma, authProvider))
      .delete("/api/auth/account")
      .set("Authorization", "Bearer good");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: "Cancel your active paid subscription in PayPal before deleting your account.",
    });
    expect(tx.user.update).not.toHaveBeenCalled();
    expect(authProvider.deleteUser).not.toHaveBeenCalled();
  });

  it("allows a deleted tombstone to retry an interrupted account deletion", async () => {
    const authProvider = provider();
    const { prisma } = prismaForUser({
      ...profile,
      name: null,
      bio: null,
      role: "deleted",
    });
    const authMiddleware = createAuthMiddleware(authProvider, {
      findOrCreateUser: vi.fn().mockResolvedValue({
        id: "u1",
        name: null,
        role: "deleted",
        createdAt: new Date("2026-01-01T00:00:00Z"),
        bio: null,
        profilePic: null,
      }),
      backfillMissingName: vi.fn(),
      recordMetadataConsentIfMissing: vi.fn(),
    });

    const res = await request(
      buildApp(prisma, authProvider, pass, storageProvider(), authMiddleware),
    )
      .delete("/api/auth/account")
      .set("Authorization", "Bearer good");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: "Account deleted successfully" });
    expect(authProvider.deleteUser).toHaveBeenCalledWith("u1");
  });
});
