import type { Prisma, PrismaClient, PrivacyConsent, PrivacyRequest } from "@prisma/client";
import { ServiceUnavailableError } from "../../core/errors";
import type { AdminPrivacyRequestsQuery } from "./Privacy.schemas";

/** Everything needed to build a data-subject export in one ownership-scoped query. */
const EXPORT_INCLUDE = {
  subscription: true,
  scores: {
    include: { quiz: { select: { title: true } } },
    orderBy: { completedAt: "desc" },
  },
  favorites: {
    include: { dinosaur: { select: { name: true, species: true } } },
    orderBy: { createdAt: "desc" },
  },
  forumPosts: {
    include: { category: { select: { name: true, slug: true } } },
    orderBy: { createdAt: "desc" },
  },
  forumReplies: {
    include: { post: { select: { title: true } } },
    orderBy: { createdAt: "desc" },
  },
  paypalOrders: { orderBy: { createdAt: "desc" } },
  privacyConsents: { orderBy: { createdAt: "desc" } },
  privacyRequests: { orderBy: { createdAt: "desc" } },
} satisfies Prisma.UserInclude;

export type PrivacyExportUser = Prisma.UserGetPayload<{ include: typeof EXPORT_INCLUDE }>;

const ADMIN_INCLUDE = {
  user: { select: { id: true, name: true, role: true } },
} satisfies Prisma.PrivacyRequestInclude;

export type AdminPrivacyRequest = Prisma.PrivacyRequestGetPayload<{ include: typeof ADMIN_INCLUDE }>;

/**
 * Prisma access for privacy consents, requests and exports. Only repositories
 * touch Prisma. Every user-facing query takes the user id from the verified JWT.
 */
export class PrivacyRepository {
  constructor(private readonly getPrisma: () => PrismaClient | undefined) {}

  private requirePrisma(): PrismaClient {
    const prisma = this.getPrisma();
    if (!prisma) {
      throw new ServiceUnavailableError("Database unavailable");
    }
    return prisma;
  }

  findUserForExport(userId: string): Promise<PrivacyExportUser | null> {
    return this.requirePrisma().user.findUnique({
      where: { id: userId },
      include: EXPORT_INCLUDE,
    });
  }

  findConsents(userId: string): Promise<PrivacyConsent[]> {
    return this.requirePrisma().privacyConsent.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
  }

  countConsents(userId: string): Promise<number> {
    return this.requirePrisma().privacyConsent.count({ where: { userId } });
  }

  async createConsents(data: Prisma.PrivacyConsentUncheckedCreateInput[]): Promise<void> {
    if (data.length === 0) return;
    await this.requirePrisma().privacyConsent.createMany({ data });
  }

  createRequest(data: Prisma.PrivacyRequestUncheckedCreateInput): Promise<PrivacyRequest> {
    return this.requirePrisma().privacyRequest.create({ data });
  }

  findRequestsByUser(userId: string): Promise<PrivacyRequest[]> {
    return this.requirePrisma().privacyRequest.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
  }

  findRequestForUser(id: number, userId: string): Promise<PrivacyRequest | null> {
    return this.requirePrisma().privacyRequest.findFirst({ where: { id, userId } });
  }

  findRequestsForAdmin(query: AdminPrivacyRequestsQuery): Promise<AdminPrivacyRequest[]> {
    return this.requirePrisma().privacyRequest.findMany({
      where: {
        ...(query.status ? { status: query.status } : {}),
        ...(query.type ? { type: query.type } : {}),
      },
      include: ADMIN_INCLUDE,
      orderBy: { createdAt: "desc" },
    });
  }

  findRequestById(id: number): Promise<AdminPrivacyRequest | null> {
    return this.requirePrisma().privacyRequest.findUnique({
      where: { id },
      include: ADMIN_INCLUDE,
    });
  }

  updateRequest(
    id: number,
    data: Prisma.PrivacyRequestUpdateInput,
  ): Promise<AdminPrivacyRequest> {
    return this.requirePrisma().privacyRequest.update({
      where: { id },
      data,
      include: ADMIN_INCLUDE,
    });
  }
}
