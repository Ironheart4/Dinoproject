/**
 * Shared privacy constants and types.
 *
 * The version string is stored with consent evidence. Bump it whenever the
 * Privacy Policy or the registration privacy notice changes materially.
 *
 * PLACEHOLDERS: values in square brackets must be completed and verified by the
 * DinoProject owner before these pages are published as final legal documents.
 */
export const PRIVACY_POLICY_VERSION = "2026-12-18";
export const TERMS_VERSION = "2026-12-18";
export const PRIVACY_LAST_UPDATED = "18 December 2026";
export const TERMS_LAST_UPDATED = "18 December 2026";

/** Existing project contact. The owner should confirm a dedicated privacy address. */
export const PRIVACY_CONTACT_EMAIL = "dinoprojectoriginal@gmail.com";

export const INFORMATION_REGULATOR_URL = "https://inforegulator.org.za";
export const INFORMATION_REGULATOR_COMPLAINTS_URL = "https://inforegulator.org.za/complaints/";
export const PAIA_GUIDE_URL = "https://inforegulator.org.za/paia/";

/** Owner-confirmed legal identity used across the Terms, Privacy Policy and PAIA manual. */
export const LEGAL_ENTITY_NAME = "Ayomide Mathins";
export const REGISTERED_ADDRESS = "oduwoleayomide42@gmail.com";
export const INFORMATION_OFFICER_PLACEHOLDER = "[INFORMATION OFFICER NAME — TO BE CONFIRMED BY OWNER]";
export const INFORMATION_OFFICER_EMAIL_PLACEHOLDER =
  "[INFORMATION OFFICER EMAIL — TO BE CONFIRMED BY OWNER]";
export const INFORMATION_OFFICER_PHONE_PLACEHOLDER =
  "[INFORMATION OFFICER TELEPHONE — TO BE CONFIRMED BY OWNER]";

export const RETENTION_PLACEHOLDER =
  "[RETENTION PERIOD — TO BE CONFIRMED BY OWNER AND LEGAL ADVISER]";

export type ConsentState = {
  marketingEmail: {
    granted: boolean;
    policyVersion: string | null;
    updatedAt: string | null;
  };
  privacyNoticeAcknowledged: {
    acknowledged: boolean;
    policyVersion: string | null;
    updatedAt: string | null;
  };
};

export type PrivacyRequestType = "access" | "correction" | "deletion";
export type PrivacyRequestStatus =
  | "submitted"
  | "in_review"
  | "awaiting_user"
  | "completed"
  | "rejected";

export type UserPrivacyRequest = {
  id: number;
  type: PrivacyRequestType;
  status: PrivacyRequestStatus;
  details: string;
  userNote: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

export const REQUEST_TYPE_LABELS: Record<PrivacyRequestType, string> = {
  access: "Access request",
  correction: "Correction request",
  deletion: "Deletion request",
};

export const REQUEST_STATUS_LABELS: Record<PrivacyRequestStatus, string> = {
  submitted: "Submitted",
  in_review: "In review",
  awaiting_user: "Awaiting your input",
  completed: "Completed",
  rejected: "Rejected",
};

export const REQUEST_STATUS_STYLES: Record<PrivacyRequestStatus, string> = {
  submitted: "bg-blue-900/40 text-blue-300 border-blue-700/50",
  in_review: "bg-amber-900/40 text-amber-300 border-amber-700/50",
  awaiting_user: "bg-purple-900/40 text-purple-300 border-purple-700/50",
  completed: "bg-green-900/40 text-green-300 border-green-700/50",
  rejected: "bg-red-900/40 text-red-300 border-red-700/50",
};
