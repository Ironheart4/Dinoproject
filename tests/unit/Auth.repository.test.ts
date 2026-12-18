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

describe("AuthRepository.deleteAccountData", () => {
  function transaction(overrides: Record<string, unknown> = {}) {
    return {
      forumPost: {
        findMany: vi.fn().mockResolvedValue([{ id: 10 }]),
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
        update: vi.fn().mockResolvedValue({}),
      },
      forumReply: {
        findMany: vi.fn().mockResolvedValue([{ postId: 20 }, { postId: 20 }, { postId: 21 }]),
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
        count: vi.fn().mockImplementation(async ({ where }: { where: { postId: number } }) =>
          where.postId === 20 ? 2 : 0,
        ),
      },
      score: { deleteMany: vi.fn().mockResolvedValue({ count: 1 }) },
      favorite: { deleteMany: vi.fn().mockResolvedValue({ count: 1 }) },
      privacyConsent: { deleteMany: vi.fn().mockResolvedValue({ count: 2 }) },
      payPalOrder: { deleteMany: vi.fn().mockResolvedValue({ count: 1 }) },
      subscription: { deleteMany: vi.fn().mockResolvedValue({ count: 1 }) },
      user: { update: vi.fn().mockResolvedValue({}) },
      ...overrides,
    };
  }

  function prismaWith(tx: ReturnType<typeof transaction>) {
    return {
      $transaction: vi.fn().mockImplementation(async (callback: (client: typeof tx) => Promise<void>) =>
        callback(tx),
      ),
    };
  }

  it("deletes child rows explicitly, recomputes surviving reply counts and leaves a tombstone", async () => {
    const tx = transaction();
    const repository = buildRepository(prismaWith(tx));

    await repository.deleteAccountData("u1");

    expect(tx.forumPost.findMany).toHaveBeenCalledWith({
      where: { userId: "u1" },
      select: { id: true },
    });
    expect(tx.forumReply.findMany).toHaveBeenCalledWith({
      where: { userId: "u1", postId: { notIn: [10] } },
      select: { postId: true },
    });
    expect(tx.score.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1" } });
    expect(tx.favorite.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1" } });
    expect(tx.privacyConsent.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1" } });
    expect(tx.forumReply.deleteMany).toHaveBeenNthCalledWith(1, {
      where: { postId: { in: [10] } },
    });
    expect(tx.forumReply.deleteMany).toHaveBeenNthCalledWith(2, {
      where: { userId: "u1" },
    });
    expect(tx.forumPost.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1" } });
    expect(tx.forumPost.update).toHaveBeenCalledTimes(2);
    expect(tx.forumPost.update).toHaveBeenNthCalledWith(1, {
      where: { id: 20 },
      data: { replyCount: 2 },
    });
    expect(tx.forumPost.update).toHaveBeenNthCalledWith(2, {
      where: { id: 21 },
      data: { replyCount: 0 },
    });
    expect(tx.payPalOrder.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1" } });
    expect(tx.subscription.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1" } });
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { name: null, bio: null, profilePic: null, role: "deleted" },
    });
  });

  it("does not filter own post IDs when the user has no posts", async () => {
    const tx = transaction({
      forumPost: {
        findMany: vi.fn().mockResolvedValue([]),
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
        update: vi.fn(),
      },
    });
    const repository = buildRepository(prismaWith(tx));

    await repository.deleteAccountData("u1");

    expect(tx.forumReply.findMany).toHaveBeenCalledWith({
      where: { userId: "u1" },
      select: { postId: true },
    });
    expect(tx.forumReply.deleteMany).toHaveBeenCalledTimes(1);
    expect(tx.forumReply.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1" } });
  });
});

describe("AuthRepository.deleteUserIfNoRetainedPrivacyEvidence", () => {
  function prismaWith(requests: number, deleted: number) {
    const tx = {
      privacyRequest: { count: vi.fn().mockResolvedValue(requests) },
      user: { deleteMany: vi.fn().mockResolvedValue({ count: deleted }) },
    };
    return {
      tx,
      prisma: {
        $transaction: vi.fn().mockImplementation(
          async (callback: (client: typeof tx) => Promise<boolean>) => callback(tx),
        ),
      },
    };
  }

  it("retains the tombstone while privacy request evidence exists", async () => {
    const { prisma, tx } = prismaWith(1, 0);
    const repository = buildRepository(prisma);

    await expect(repository.deleteUserIfNoRetainedPrivacyEvidence("u1")).resolves.toBe(false);
    expect(tx.user.deleteMany).not.toHaveBeenCalled();
  });

  it("removes the tombstone when no privacy request evidence remains", async () => {
    const { prisma, tx } = prismaWith(0, 1);
    const repository = buildRepository(prisma);

    await expect(repository.deleteUserIfNoRetainedPrivacyEvidence("u1")).resolves.toBe(true);
    expect(tx.user.deleteMany).toHaveBeenCalledWith({ where: { id: "u1" } });
  });

  it("reports false when the tombstone row was already absent", async () => {
    const { prisma } = prismaWith(0, 0);
    const repository = buildRepository(prisma);

    await expect(repository.deleteUserIfNoRetainedPrivacyEvidence("u1")).resolves.toBe(false);
  });
});
