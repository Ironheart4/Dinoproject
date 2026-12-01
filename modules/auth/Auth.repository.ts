import type { PrismaClient, Subscription, User } from "@prisma/client";
import { BadRequestError, ServiceUnavailableError } from "../../core/errors";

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

  /** Creates the profile row. A duplicate id returns 400 `User already exists` (kept from the old route). */
  async createUser(data: NewUser): Promise<User> {
    try {
      return await this.requirePrisma().user.create({ data });
    } catch (error) {
      if (isUniqueViolation(error)) throw new BadRequestError("User already exists");
      throw error;
    }
  }

  /**
   * Returns the profile row, creating it on first sight (covers users who signed up but whose
   * profile insert failed). Safe under two simultaneous first requests.
   */
  async findOrCreateUser(data: NewUser): Promise<User> {
    const existing = await this.findUserById(data.id);
    if (existing) return existing;
    try {
      return await this.requirePrisma().user.create({ data });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      const raced = await this.findUserById(data.id);
      if (raced) return raced;
      throw error;
    }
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
