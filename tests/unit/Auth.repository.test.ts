import { describe, expect, it, vi } from "vitest";
import { AuthRepository } from "../../modules/auth/Auth.repository";

const NEW_USER = { id: "auth-uuid", name: "Ayo", role: "user" };

function buildRepository(prisma: unknown) {
  return new AuthRepository(() => prisma as never);
}

describe("AuthRepository.findOrCreateUser", () => {
  it("returns an existing profile without inserting or overwriting it", async () => {
    const existing = { id: "auth-uuid", name: "Existing", role: "admin" };
    const create = vi.fn();
    const repository = buildRepository({
      user: { findUnique: vi.fn().mockResolvedValue(existing), create },
    });

    await expect(repository.findOrCreateUser(NEW_USER)).resolves.toBe(existing);
    expect(create).not.toHaveBeenCalled();
  });

  it("inserts the profile when the trigger has not created it", async () => {
    const created = { id: "auth-uuid", name: "Ayo", role: "user" };
    const create = vi.fn().mockResolvedValue(created);
    const repository = buildRepository({
      user: { findUnique: vi.fn().mockResolvedValue(null), create },
    });

    await expect(repository.findOrCreateUser(NEW_USER)).resolves.toBe(created);
    expect(create).toHaveBeenCalledWith({ data: NEW_USER });
  });

  it("loads the existing profile after a duplicate insert (P2002)", async () => {
    const existing = { id: "auth-uuid", name: "Existing", role: "admin" };
    const duplicate = Object.assign(new Error("duplicate"), { code: "P2002" });
    const findUnique = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(existing);
    const repository = buildRepository({
      user: { findUnique, create: vi.fn().mockRejectedValue(duplicate) },
    });

    await expect(repository.findOrCreateUser(NEW_USER)).resolves.toBe(existing);
    expect(findUnique).toHaveBeenCalledTimes(2);
  });

  it("loads the existing profile when an insert returns no row", async () => {
    const existing = { id: "auth-uuid", name: "Existing", role: "user" };
    const findUnique = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(existing);
    const repository = buildRepository({
      user: { findUnique, create: vi.fn().mockResolvedValue(undefined) },
    });

    await expect(repository.findOrCreateUser(NEW_USER)).resolves.toBe(existing);
  });

  it("rethrows a duplicate error when the profile still cannot be found", async () => {
    const duplicate = Object.assign(new Error("duplicate"), { code: "P2002" });
    const repository = buildRepository({
      user: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockRejectedValue(duplicate),
      },
    });

    await expect(repository.findOrCreateUser(NEW_USER)).rejects.toBe(duplicate);
  });

  it("rethrows non-duplicate insert failures", async () => {
    const failure = new Error("database offline");
    const repository = buildRepository({
      user: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn().mockRejectedValue(failure) },
    });

    await expect(repository.findOrCreateUser(NEW_USER)).rejects.toBe(failure);
  });
});

describe("AuthRepository.backfillMissingName", () => {
  it("fills only a null or empty name and reports the stored value", async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const repository = buildRepository({ user: { updateMany } });

    await expect(repository.backfillMissingName("auth-uuid", "  Ayo  ")).resolves.toBe("Ayo");
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: "auth-uuid", OR: [{ name: null }, { name: "" }] },
      data: { name: "Ayo" },
    });
  });

  it("does not write when an existing name is present", async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 0 });
    const repository = buildRepository({ user: { updateMany } });

    await expect(repository.backfillMissingName("auth-uuid", "Ayo")).resolves.toBeNull();
  });

  it("ignores blank metadata and never touches the database", async () => {
    const updateMany = vi.fn();
    const repository = buildRepository({ user: { updateMany } });

    await expect(repository.backfillMissingName("auth-uuid", "   ")).resolves.toBeNull();
    expect(updateMany).not.toHaveBeenCalled();
  });

  it("trims the provider name to the database column limit", async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const repository = buildRepository({ user: { updateMany } });

    await repository.backfillMissingName("auth-uuid", "x".repeat(150));
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: "auth-uuid", OR: [{ name: null }, { name: "" }] },
      data: { name: "x".repeat(100) },
    });
  });
});
