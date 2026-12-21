import type { SupabaseClient } from "@supabase/supabase-js";
import { BadRequestError, InternalError, UnauthorizedError } from "../../core/errors";
import { logger } from "../../core/logger";
import type {
  AuthProvider,
  AuthRefreshResult,
  AuthSignInResult,
  AuthSignUpInput,
  AuthSignUpResult,
  AuthUserInfo,
  PrivacySignupMetadata,
} from "./AuthProvider";

function readPrivacyMetadata(metadata: Record<string, unknown> | undefined): PrivacySignupMetadata | undefined {
  if (!metadata) return undefined;

  const privacy: PrivacySignupMetadata = {};
  if (typeof metadata.privacy_notice_version === "string") {
    privacy.privacyNoticeVersion = metadata.privacy_notice_version;
  }
  if (typeof metadata.privacy_acknowledged === "boolean") {
    privacy.privacyAcknowledged = metadata.privacy_acknowledged;
  }
  if (typeof metadata.marketing_consent === "boolean") {
    privacy.marketingConsent = metadata.marketing_consent;
  }
  return Object.keys(privacy).length > 0 ? privacy : undefined;
}

/**
 * Display-name fallback for any provider. OAuth metadata varies by provider and is not
 * guaranteed, so each candidate is checked before use.
 */
function readDisplayName(metadata: Record<string, unknown> | undefined): string | undefined {
  if (!metadata) return undefined;
  for (const key of ["name", "full_name", "user_name", "preferred_username"]) {
    const value = metadata[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

export class SupabaseAuthProvider implements AuthProvider {
  constructor(
    private readonly supabase: SupabaseClient,
    /** Service-role client used only for Auth admin operations (account deletion). */
    private readonly adminClient: SupabaseClient,
  ) {}

  async signUp(input: AuthSignUpInput): Promise<AuthSignUpResult> {
    const { data, error } = await this.supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        captchaToken: input.captchaToken,
        data: {
          name: input.name,
          ...(input.privacy?.privacyNoticeVersion
            ? { privacy_notice_version: input.privacy.privacyNoticeVersion }
            : {}),
          ...(input.privacy?.privacyAcknowledged !== undefined
            ? { privacy_acknowledged: input.privacy.privacyAcknowledged }
            : {}),
          ...(input.privacy?.marketingConsent !== undefined
            ? { marketing_consent: input.privacy.marketingConsent }
            : {}),
        },
      },
    });
    if (error) {
      logger.error("Supabase signup error", { message: error.message });
      throw new BadRequestError(error.message);
    }
    if (!data.user) throw new BadRequestError("Registration failed");
    // Supabase returns a user with no identities when the email is already
    // registered. Never use that response as a new profile UUID.
    if (data.user.identities && data.user.identities.length === 0) {
      throw new BadRequestError("User already registered");
    }
    return { userId: data.user.id, email: data.user.email };
  }

  async signIn(
    email: string,
    password: string,
    captchaToken?: string,
  ): Promise<AuthSignInResult> {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email,
      password,
      options: { captchaToken },
    });
    if (error) {
      logger.error("Supabase login error", { message: error.message });
      throw new UnauthorizedError("Invalid credentials");
    }
    if (!data.user || !data.session) throw new UnauthorizedError("Login failed");
    const metadata = data.user.user_metadata as Record<string, unknown> | undefined;
    return {
      userId: data.user.id,
      email: data.user.email,
      nameFromMetadata: readDisplayName(metadata),
      privacyMetadata: readPrivacyMetadata(metadata),
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
    };
  }

  async refresh(refreshToken: string): Promise<AuthRefreshResult> {
    const { data, error } = await this.supabase.auth.refreshSession({ refresh_token: refreshToken });
    if (error || !data.session) throw new UnauthorizedError("Invalid refresh token");
    return {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
    };
  }

  async getUser(accessToken: string): Promise<AuthUserInfo | null> {
    const { data: { user }, error } = await this.supabase.auth.getUser(accessToken);
    if (error || !user) return null;
    const metadata = user.user_metadata as Record<string, unknown> | undefined;
    return {
      id: user.id,
      email: user.email,
      name: readDisplayName(metadata),
      privacyMetadata: readPrivacyMetadata(metadata),
    };
  }

  async userExists(userId: string): Promise<boolean> {
    const { data, error } = await this.adminClient.auth.admin.getUserById(userId);
    if (!error) return Boolean(data.user);
    if (error.status === 404 || error.code === "user_not_found") return false;
    logger.error("Supabase account existence check failed", { userId, message: error.message });
    throw new InternalError("Failed to verify account deletion");
  }

  async deleteUser(userId: string): Promise<void> {
    const { error } = await this.adminClient.auth.admin.deleteUser(userId);
    if (!error) return;
    // Treat an already-deleted Auth user as success so an interrupted request can be retried.
    if (error.status === 404 || error.code === "user_not_found") return;
    logger.error("Supabase delete user error", { userId, message: error.message });
    throw new InternalError("Failed to delete account");
  }
}
