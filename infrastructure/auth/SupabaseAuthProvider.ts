import type { SupabaseClient } from "@supabase/supabase-js";
import { BadRequestError, UnauthorizedError } from "../../core/errors";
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

export class SupabaseAuthProvider implements AuthProvider {
  constructor(private readonly supabase: SupabaseClient) {}

  async signUp(input: AuthSignUpInput): Promise<AuthSignUpResult> {
    const { data, error } = await this.supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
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
    return { userId: data.user.id, email: data.user.email };
  }

  async signIn(email: string, password: string): Promise<AuthSignInResult> {
    const { data, error } = await this.supabase.auth.signInWithPassword({ email, password });
    if (error) {
      logger.error("Supabase login error", { message: error.message });
      throw new UnauthorizedError("Invalid credentials");
    }
    if (!data.user || !data.session) throw new UnauthorizedError("Login failed");
    return {
      userId: data.user.id,
      email: data.user.email,
      nameFromMetadata: data.user.user_metadata?.name as string | undefined,
      privacyMetadata: readPrivacyMetadata(data.user.user_metadata as Record<string, unknown> | undefined),
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
    };
  }

  async signOut(): Promise<void> {
    await this.supabase.auth.signOut();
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
    return {
      id: user.id,
      email: user.email,
      name: user.user_metadata?.name as string | undefined,
    };
  }
}
