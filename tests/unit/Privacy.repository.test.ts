import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { PrivacyRepository } from "../../modules/privacy/Privacy.repository";

const orphanedRequest = {
  id: 12,
  userId: null,
  type: "deletion",
  status: "in_review",
  details: "Please remove my account",
  userNote: null,
  internalNote: "Reviewed",
  actionTaken: null,
  createdAt: new Date("2026-12-01T00:00:00Z"),
  updatedAt: new Date("2026-12-02T00:00:00Z"),
  completedAt: null,
  user: null,
};

describe("PrivacyRepository orphaned requests", () => {
  it("returns and updates requests after their user relation has been nulled", async () => {
    const findMany = vi.fn().mockResolvedValue([orphanedRequest]);
    const update = vi.fn().mockResolvedValue({ ...orphanedRequest, status: "completed" });
    const repository = new PrivacyRepository(() => ({
      privacyRequest: { findMany, update },
    } as unknown as PrismaClient));

    await expect(repository.findRequestsForAdmin({})).resolves.toEqual([orphanedRequest]);
    await expect(
      repository.updateRequest(12, { status: "completed" }),
    ).resolves.toMatchObject({ userId: null, user: null, status: "completed" });
    expect(findMany).toHaveBeenCalledWith({
      where: {},
      include: { user: { select: { id: true, name: true, role: true } } },
      orderBy: { createdAt: "desc" },
    });
    expect(update).toHaveBeenCalledWith({
      where: { id: 12 },
      data: { status: "completed" },
      include: { user: { select: { id: true, name: true, role: true } } },
    });
  });
});
