import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { InternalError } from "../../core/errors";
import { SupabaseAuthProvider } from "../../infrastructure/auth/SupabaseAuthProvider";

function buildProvider(deleteUser: ReturnType<typeof vi.fn>) {
  const anonClient = {} as SupabaseClient;
  const adminClient = {
    auth: { admin: { deleteUser, getUserById: vi.fn() } },
  } as unknown as SupabaseClient;
  return new SupabaseAuthProvider(anonClient, adminClient);
}

describe("SupabaseAuthProvider.deleteUser", () => {
  it("deletes the Auth user through the service-role admin client", async () => {
    const deleteUser = vi.fn().mockResolvedValue({ data: {}, error: null });
    await expect(buildProvider(deleteUser).deleteUser("u1")).resolves.toBeUndefined();
    expect(deleteUser).toHaveBeenCalledWith("u1");
  });

  it("treats an already-deleted Auth user as success for retries", async () => {
    const byStatus = vi.fn().mockResolvedValue({
      data: { user: null },
      error: { status: 404, message: "User not found" },
    });
    await expect(buildProvider(byStatus).deleteUser("u1")).resolves.toBeUndefined();

    const byCode = vi.fn().mockResolvedValue({
      data: { user: null },
      error: { status: 400, code: "user_not_found", message: "User not found" },
    });
    await expect(buildProvider(byCode).deleteUser("u1")).resolves.toBeUndefined();
  });

  it("throws an internal error for other admin deletion failures", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const deleteUser = vi.fn().mockResolvedValue({
      data: { user: null },
      error: { status: 500, message: "auth unavailable" },
    });

    await expect(buildProvider(deleteUser).deleteUser("u1")).rejects.toThrow(InternalError);
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});

describe("SupabaseAuthProvider.userExists", () => {
  it("checks the Auth identity through the server-side admin client", async () => {
    const getUserById = vi.fn().mockResolvedValue({
      data: { user: { id: "u1" } },
      error: null,
    });
    const provider = new SupabaseAuthProvider(
      {} as SupabaseClient,
      { auth: { admin: { getUserById } } } as unknown as SupabaseClient,
    );

    await expect(provider.userExists("u1")).resolves.toBe(true);
    expect(getUserById).toHaveBeenCalledWith("u1");
  });

  it("treats a missing Auth identity as absent and surfaces verification errors", async () => {
    const missing = new SupabaseAuthProvider(
      {} as SupabaseClient,
      {
        auth: {
          admin: {
            getUserById: vi.fn().mockResolvedValue({
              data: { user: null },
              error: { status: 404, message: "User not found" },
            }),
          },
        },
      } as unknown as SupabaseClient,
    );
    await expect(missing.userExists("u1")).resolves.toBe(false);

    const unavailable = new SupabaseAuthProvider(
      {} as SupabaseClient,
      {
        auth: {
          admin: {
            getUserById: vi.fn().mockResolvedValue({
              data: { user: null },
              error: { status: 500, message: "auth unavailable" },
            }),
          },
        },
      } as unknown as SupabaseClient,
    );
    await expect(unavailable.userExists("u1")).rejects.toThrow(InternalError);
  });
});

describe("SupabaseAuthProvider CAPTCHA forwarding", () => {
  it("forwards signup and login tokens to Supabase Auth", async () => {
    const signUp = vi.fn().mockResolvedValue({
      data: { user: { id: "u1", email: "a@b.c", identities: [{}] } },
      error: null,
    });
    const signInWithPassword = vi.fn().mockResolvedValue({
      data: {
        user: { id: "u1", email: "a@b.c", user_metadata: {} },
        session: { access_token: "at", refresh_token: "rt" },
      },
      error: null,
    });
    const anonClient = {
      auth: { signUp, signInWithPassword },
    } as unknown as SupabaseClient;
    const adminClient = {
      auth: { admin: { deleteUser: vi.fn(), getUserById: vi.fn() } },
    } as unknown as SupabaseClient;
    const provider = new SupabaseAuthProvider(anonClient, adminClient);

    await provider.signUp({
      email: "a@b.c",
      password: "secret1",
      name: "Ayo",
      captchaToken: "signup-token",
    });
    await provider.signIn("a@b.c", "secret1", "login-token");

    expect(signUp).toHaveBeenCalledWith({
      email: "a@b.c",
      password: "secret1",
      options: { captchaToken: "signup-token", data: { name: "Ayo" } },
    });
    expect(signInWithPassword).toHaveBeenCalledWith({
      email: "a@b.c",
      password: "secret1",
      options: { captchaToken: "login-token" },
    });
  });
});
