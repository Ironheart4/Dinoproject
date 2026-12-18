import { z } from "zod";

/** Request types a data subject can submit from the privacy dashboard. */
export const PRIVACY_REQUEST_TYPES = ["access", "correction", "deletion"] as const;
export type PrivacyRequestType = (typeof PRIVACY_REQUEST_TYPES)[number];

/** Workflow states. `completed` and `rejected` are terminal for reporting purposes. */
export const PRIVACY_REQUEST_STATUSES = [
  "submitted",
  "in_review",
  "awaiting_user",
  "completed",
  "rejected",
] as const;
export type PrivacyRequestStatus = (typeof PRIVACY_REQUEST_STATUSES)[number];

/** Consent evidence types stored in `privacy_consents`. */
export const CONSENT_TYPES = ["privacy_notice_acknowledged", "marketing_email"] as const;

export const PRIVACY_POLICY_VERSION_MAX = 50;
export const PRIVACY_DETAILS_MIN = 10;
export const PRIVACY_DETAILS_MAX = 5000;
export const PRIVACY_NOTE_MAX = 2000;
export const PRIVACY_INTERNAL_NOTE_MAX = 5000;

export const privacyEmptyQuerySchema = z.object({});

/** Export format. JSON is the complete machine-readable record; CSV is a flat view. */
export const privacyExportQuerySchema = z.object({
  format: z.enum(["json", "csv"]).optional(),
});

/**
 * Body for consent updates. `privacyAcknowledged` is sent by the post-OAuth
 * onboarding step; the privacy dashboard updates marketing consent only.
 */
export const updateConsentBodySchema = z.object({
  marketingEmail: z.boolean(),
  policyVersion: z.string().trim().min(1).max(PRIVACY_POLICY_VERSION_MAX),
  privacyAcknowledged: z.boolean().optional(),
});

/** Body for a new access/correction/deletion request. */
export const createPrivacyRequestBodySchema = z.object({
  type: z.enum(PRIVACY_REQUEST_TYPES),
  details: z.string().trim().min(PRIVACY_DETAILS_MIN).max(PRIVACY_DETAILS_MAX),
});

/** Route parameter for a request id. */
export const privacyRequestParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

/** Optional admin list filters. */
export const adminPrivacyRequestsQuerySchema = z.object({
  status: z.enum(PRIVACY_REQUEST_STATUSES).optional(),
  type: z.enum(PRIVACY_REQUEST_TYPES).optional(),
});

/**
 * Admin update body. At least one field must be present. `userNote` is the
 * response shown to the data subject; `internalNote` and `actionTaken` stay
 * inside the admin app.
 */
export const adminUpdatePrivacyRequestBodySchema = z
  .object({
    status: z.enum(PRIVACY_REQUEST_STATUSES).optional(),
    userNote: z.string().trim().max(PRIVACY_NOTE_MAX).optional(),
    internalNote: z.string().trim().max(PRIVACY_INTERNAL_NOTE_MAX).optional(),
    actionTaken: z.string().trim().max(PRIVACY_INTERNAL_NOTE_MAX).optional(),
  })
  .refine(
    (body) =>
      body.status !== undefined ||
      body.userNote !== undefined ||
      body.internalNote !== undefined ||
      body.actionTaken !== undefined,
    { message: "At least one field is required" },
  );

export type UpdateConsentBody = z.infer<typeof updateConsentBodySchema>;
export type CreatePrivacyRequestBody = z.infer<typeof createPrivacyRequestBodySchema>;
export type AdminPrivacyRequestsQuery = z.infer<typeof adminPrivacyRequestsQuerySchema>;
export type AdminUpdatePrivacyRequestBody = z.infer<typeof adminUpdatePrivacyRequestBodySchema>;
