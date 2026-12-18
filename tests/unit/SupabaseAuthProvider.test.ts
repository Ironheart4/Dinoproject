import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { InternalError } from "../../core/errors";
import { SupabaseAuthProvider } from "../../infrastructure/auth/SupabaseAuthProvider";

function buildProvider(deleteUser: ReturnType<typeof vi.fn>) {
  const anonClient = {} as SupabaseClient;
  const adminClient = {
    auth: { admin: { deleteUser } },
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
