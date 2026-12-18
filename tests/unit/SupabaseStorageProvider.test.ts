import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { InternalError } from "../../core/errors";
import { SupabaseStorageProvider } from "../../infrastructure/storage/SupabaseStorageProvider";

function buildProvider(remove: ReturnType<typeof vi.fn>) {
  const from = vi.fn().mockReturnValue({ remove });
  const client = { storage: { from } } as unknown as SupabaseClient;
  return { provider: new SupabaseStorageProvider(client, "pics"), from };
}

describe("SupabaseStorageProvider.removeObject", () => {
  it("removes the object from the configured bucket", async () => {
    const remove = vi.fn().mockResolvedValue({ data: [], error: null });
    const { provider, from } = buildProvider(remove);

    await expect(provider.removeObject("u1/avatar.png")).resolves.toBeUndefined();
    expect(from).toHaveBeenCalledWith("pics");
    expect(remove).toHaveBeenCalledWith(["u1/avatar.png"]);
  });

  it("throws when Storage reports an error", async () => {
    const remove = vi.fn().mockResolvedValue({ data: null, error: { message: "denied" } });
    const { provider } = buildProvider(remove);

    await expect(provider.removeObject("u1/avatar.png")).rejects.toThrow(InternalError);
  });
});
