import type { PrismaClient, Subscription, User } from "@prisma/client";
import { ServiceUnavailableError } from "../../core/errors";
import { DELETED_ACCOUNT_ROLE } from "../../core/types";

export type UserWithSubscription = User & { subscription: Subscription | null };

export interface NewUser {
  id: string;
  name: string;
  role: string;
}

export interface RegistrationConsentInput {
  privacyNoticeVersion?: string;
  privacyAcknowledged?: boolean;
  marketingConsent?: boolean;
}

const DEFAULT_POLICY_VERSION = "unversioned";

/** Prisma error code for a unique constraint violation. */
const UNIQUE_VIOLATION = "P2002";

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === UNIQUE_VIOLATION
  );
}

/**
 * Prisma access for user profile rows (the `users` table mirrors Supabase Auth users).
 * Only repositories touch Prisma.
 */
export class AuthRepository {
  constructor(private readonly getPrisma: () => PrismaClient | undefined) {}

  private requirePrisma(): PrismaClient {
    const prisma = this.getPrisma();
    if (!prisma) {
      throw new ServiceUnavailableError("Database unavailable");
    }
    return prisma;
  }

  findUserById(id: string): Promise<User | null> {
    return this.requirePrisma().user.findUnique({ where: { id } });
  }

  findUserWithSubscription(id: string): Promise<UserWithSubscription | null> {
    return this.requirePrisma().user.findUnique({
      where: { id },
      include: { subscription: true },
    });
  }

  countAdmins(): Promise<number> {
    return this.requirePrisma().user.count({ where: { role: "admin" } });
  }

  withAccountDeletionLock<T>(operation: () => Promise<T>): Promise<T> {
    return this.requirePrisma().$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended('dinoproject:account-deletion', 0))`;
        return operation();
      },
      { timeout: 120_000 },
    );
  }

  /**
   * Erases private account data and anonymizes the profile while preserving
   * forum discussions and payment history for the auth deletion's SET NULL FKs.
   */
  async deleteAccountData(userId: string): Promise<void> {
    const prisma = this.requirePrisma();
    await prisma.$transaction(async (tx) => {
      await tx.score.deleteMany({ where: { userId } });
      await tx.favorite.deleteMany({ where: { userId } });
      await tx.privacyConsent.deleteMany({ where: { userId } });

      await tx.user.update({
        where: { id: userId },
        data: { name: null, bio: null, role: DELETED_ACCOUNT_ROLE },
      });
    });
  }

  async clearProfilePicture(userId: string): Promise<void> {
    await this.requirePrisma().user.update({
      where: { id: userId },
      data: { profilePic: null },
    });
  }

  /**
   * Returns the profile row, creating it only when the database trigger has not already done so.
   * The `auth.users` trigger normally creates `public.users` first, so a duplicate insert is an
   * expected race, not a failed registration: on a unique violation (or an insert that yields no
   * row) the existing profile is loaded by the Auth user's UUID and returned unchanged. Existing
   * names, profile fields and roles are never overwritten.
   */
  async findOrCreateUser(data: NewUser): Promise<User> {
    const existing = await this.findUserById(data.id);
    if (existing) return existing;

    let insertError: unknown;
    try {
      const created = await this.requirePrisma().user.create({ data });
      if (created) return created;
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      insertError = error;
    }

    const raced = await this.findUserById(data.id);
    if (raced) return raced;

    if (insertError) throw insertError;
    throw new ServiceUnavailableError("Could not create user profile");
  }

  /**
   * Fills a missing display name from verified Auth metadata. Only a null or
   * empty profile name is changed; an existing name is never overwritten. The
   * provider value is trimmed to the database column limit.
   */
  async backfillMissingName(id: string, name: string): Promise<string | null> {
    const clean = name.trim().slice(0, 100);
    if (!clean) return null;

    const result = await this.requirePrisma().user.updateMany({
      where: { id, OR: [{ name: null }, { name: "" }] },
      data: { name: clean },
    });
    return result.count > 0 ? clean : null;
  }

  /**
   * Writes registration privacy evidence. Marketing is opt-in, so a `false`
   * value is also recorded (with `withdrawnAt`) to prove the default was off.
   */
  async recordRegistrationConsent(
    userId: string,
    input: RegistrationConsentInput,
    now: Date = new Date(),
  ): Promise<void> {
    if (input.privacyAcknowledged === undefined && input.marketingConsent === undefined) return;

    const policyVersion = input.privacyNoticeVersion?.trim() || DEFAULT_POLICY_VERSION;
    const rows: Array<{
      userId: string;
      consentType: string;
      granted: boolean;
      policyVersion: string;
      source: string;
      withdrawnAt?: Date | null;
    }> = [];

    if (input.privacyAcknowledged) {
      rows.push({
        userId,
        consentType: "privacy_notice_acknowledged",
        granted: true,
        policyVersion,
        source: "registration",
      });
    }
    if (input.marketingConsent !== undefined) {
      rows.push({
        userId,
        consentType: "marketing_email",
        granted: input.marketingConsent,
        policyVersion,
        source: "registration",
        withdrawnAt: input.marketingConsent ? null : now,
      });
    }

    if (rows.length > 0) {
      await this.requirePrisma().privacyConsent.createMany({ data: rows });
    }
  }

  /**
   * Fallback for the browser registration flow: the frontend writes privacy
   * metadata to Supabase before calling this API. If the local consent write
   * failed, capture it once on the next successful login. Existing consent
   * rows are never overwritten.
   */
  async recordMetadataConsentIfMissing(
    userId: string,
    input: RegistrationConsentInput,
  ): Promise<boolean> {
    if (!input.privacyNoticeVersion) return false;
    const existing = await this.requirePrisma().privacyConsent.count({ where: { userId } });
    if (existing > 0) return false;
    await this.recordRegistrationConsent(userId, input);
    return true;
  }
}
