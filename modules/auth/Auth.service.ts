import { BadRequestError, InternalError, NotFoundError, UnauthorizedError } from "../../core/errors";
import { logger } from "../../core/logger";
import { DELETED_ACCOUNT_ROLE } from "../../core/types";
import type { AuthProvider } from "../../infrastructure/auth/AuthProvider";
import type { StorageProvider } from "../../infrastructure/storage/StorageProvider";
import type { AuthRepository } from "./Auth.repository";
import type { LoginBody, RegisterBody } from "./Auth.schemas";

const DEFAULT_ROLE = "user";
export const DELETED_ACCOUNT_MESSAGE = "Account has been deleted";
const REGISTERED_MESSAGE = "Registration successful! Please check your email to verify your account.";
const LAST_ADMIN_MESSAGE = "The last admin account cannot be deleted. Assign another admin first.";
const ACTIVE_SUBSCRIPTION_MESSAGE =
  "Cancel your active paid subscription in PayPal before deleting your account.";
const PAID_PLANS = new Set(["premium", "donor"]);

/** Display name for a user without a stored one: metadata name, else the email prefix, else "User". */
export function defaultDisplayName(info: { name?: string; email?: string }): string {
  return info.name || info.email?.split("@")[0] || "User";
}

/**
 * A paid subscription blocks self-service deletion only while it is active and
 * unexpired. Historical PayPal orders and cancelled/expired subscriptions do not.
 */
export function hasActivePaidSubscription(
  subscription: { plan: string; status: string; endDate: Date | null } | null | undefined,
  now: number = Date.now(),
): boolean {
  if (!subscription || !PAID_PLANS.has(subscription.plan)) return false;
  if (subscription.status !== "active") return false;
  return !subscription.endDate || subscription.endDate.getTime() > now;
}

/**
 * Registration, login, token refresh and "who am I". Supabase Auth owns passwords and tokens
 * (behind `AuthProvider`); our `users` table owns the role and profile. No Express types here.
 */
export class AuthService {
  constructor(
    private readonly provider: AuthProvider,
    private readonly repository: AuthRepository,
    private readonly storage: StorageProvider,
  ) {}

  /**
   * Registers an email/password account. When the browser has already created the Supabase
   * user and sends its access token, the verified Auth UUID is used and no second sign-up is
   * attempted. The profile insert is idempotent because the database trigger may already have
   * created the row; `findOrCreateUser` then returns the existing profile without changing it.
   */
  async register(input: RegisterBody, accessToken?: string) {
    if (accessToken) {
      const authUser = await this.provider.getUser(accessToken);
      if (!authUser) throw new UnauthorizedError("Invalid token");
      return this.completeRegistration(
        { id: authUser.id, name: input.name, email: authUser.email, message: "Registration successful!" },
        input,
      );
    }

    const signedUp = await this.provider.signUp({
      email: input.email,
      password: input.password,
      name: input.name,
      captchaToken: input.captchaToken,
      privacy: {
        privacyNoticeVersion: input.privacyNoticeVersion,
        privacyAcknowledged: input.privacyAcknowledged,
        marketingConsent: input.marketingConsent,
      },
    });
    return this.completeRegistration(
      { id: signedUp.userId, name: input.name, email: signedUp.email, message: REGISTERED_MESSAGE },
      input,
    );
  }

  private async completeRegistration(
    account: { id: string; name: string; email: string | undefined; message: string },
    input: RegisterBody,
  ) {
    const user = await this.repository.findOrCreateUser({
      id: account.id,
      name: account.name,
      role: DEFAULT_ROLE,
    });
    if (user.role === DELETED_ACCOUNT_ROLE) throw new UnauthorizedError(DELETED_ACCOUNT_MESSAGE);

    // Consent evidence must not block account creation if the new table has not
    // been migrated yet. The failure is logged and retried from Supabase metadata
    // on the next authenticated request.
    try {
      await this.repository.recordRegistrationConsent(user.id, input);
    } catch (error) {
      logger.error("Failed to record registration privacy evidence", {
        userId: user.id,
        message: String(error),
      });
    }

    return {
      id: user.id,
      name: user.name ?? account.name,
      email: account.email,
      message: account.message,
    };
  }

  async login(input: LoginBody) {
    const session = await this.provider.signIn(input.email, input.password, input.captchaToken);
    const user = await this.repository.findOrCreateUser({
      id: session.userId,
      name: defaultDisplayName({ name: session.nameFromMetadata, email: input.email }),
      role: DEFAULT_ROLE,
    });
    if (user.role === DELETED_ACCOUNT_ROLE) throw new UnauthorizedError(DELETED_ACCOUNT_MESSAGE);

    if (session.privacyMetadata) {
      try {
        await this.repository.recordMetadataConsentIfMissing(user.id, session.privacyMetadata);
      } catch (error) {
        logger.error("Failed to sync registration privacy evidence", {
          userId: user.id,
          message: String(error),
        });
      }
    }

    return {
      token: session.accessToken,
      refreshToken: session.refreshToken,
      user: { id: user.id, name: user.name, email: session.email, role: user.role },
    };
  }

  /**
   * Stateless logout acknowledgement. The browser revokes its own Supabase
   * refresh token with `supabase.auth.signOut()`. The server must not call
   * `signOut()` on the shared client: it has no per-request session and could
   * affect another request. Access tokens remain stateless JWTs until expiry;
   * revoking one earlier would need a Supabase admin sign-out (not done here).
   */
  async logout() {
    return { message: "Logged out successfully" };
  }

  async refresh(refreshToken: string) {
    const session = await this.provider.refresh(refreshToken);
    return { token: session.accessToken, refreshToken: session.refreshToken };
  }

  async me(userId: string, email: string | undefined) {
    const user = await this.repository.findUserWithSubscription(userId);
    if (!user) throw new NotFoundError("User not found");
    return {
      id: user.id,
      name: user.name,
      email,
      role: user.role,
      createdAt: user.createdAt,
      subscription: user.subscription,
    };
  }

  /**
   * Self-service account closure. The repository serializes deletions, removes
   * private app data, anonymizes retained authors, and preserves payment and
   * forum history. The last remaining admin and active paid entitlements remain
   * protected.
   */
  deleteAccount(userId: string) {
    return this.repository.withAccountDeletionLock(() => this.deleteAccountLocked(userId));
  }

  private async deleteAccountLocked(userId: string) {
    const user = await this.repository.findUserWithSubscription(userId);
    if (!user) {
      if (!(await this.provider.userExists(userId))) {
        return { message: "Account deleted successfully" };
      }
      throw new NotFoundError("User not found");
    }

    if (user.role === "admin" && (await this.repository.countAdmins()) <= 1) {
      throw new BadRequestError(LAST_ADMIN_MESSAGE);
    }

    if (hasActivePaidSubscription(user.subscription)) {
      throw new BadRequestError(ACTIVE_SUBSCRIPTION_MESSAGE);
    }

    await this.repository.deleteAccountData(userId);

    if (user.profilePic) {
      const objectPath = this.storage.publicUrlToObjectPath(user.profilePic);
      if (objectPath) {
        try {
          await this.storage.removeObject(objectPath);
        } catch (error) {
          logger.error("Failed to remove profile picture during account deletion", {
            userId,
            message: String(error),
          });
          throw error;
        }
      }
    }
    await this.repository.clearProfilePicture(userId);

    try {
      await this.provider.deleteUser(userId);
    } catch (error) {
      if (await this.provider.userExists(userId)) throw error;
    }
    if (await this.provider.userExists(userId)) {
      throw new InternalError("Failed to verify account deletion");
    }

    return { message: "Account deleted successfully" };
  }
}
