export interface PrivacySignupMetadata {
  privacyNoticeVersion?: string;
  privacyAcknowledged?: boolean;
  marketingConsent?: boolean;
}

export interface AuthSignUpInput {
  email: string;
  password: string;
  name: string;
  captchaToken?: string;
  /** Optional privacy evidence copied into Supabase user metadata. */
  privacy?: PrivacySignupMetadata;
}

export interface AuthSignUpResult {
  userId: string;
  email: string | undefined;
}

export interface AuthSignInResult {
  userId: string;
  email: string | undefined;
  nameFromMetadata: string | undefined;
  /** Privacy evidence stored in Supabase user metadata at registration, if present. */
  privacyMetadata?: PrivacySignupMetadata;
  accessToken: string;
  refreshToken: string;
}

export interface AuthRefreshResult {
  accessToken: string;
  refreshToken: string;
}

export interface AuthUserInfo {
  id: string;
  email?: string;
  name?: string;
  /** Privacy evidence copied into Supabase user metadata at registration, if present. */
  privacyMetadata?: PrivacySignupMetadata;
}

export interface AuthProvider {
  signUp(input: AuthSignUpInput): Promise<AuthSignUpResult>;
  signIn(email: string, password: string, captchaToken?: string): Promise<AuthSignInResult>;
  refresh(refreshToken: string): Promise<AuthRefreshResult>;
  getUser(accessToken: string): Promise<AuthUserInfo | null>;
  /** Checks an Auth identity through the server-side admin client. */
  userExists(userId: string): Promise<boolean>;
  /** Permanently removes the upstream auth identity using server-side admin credentials. */
  deleteUser(userId: string): Promise<void>;
}
