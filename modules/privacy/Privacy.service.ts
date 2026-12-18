import { NotFoundError } from "../../core/errors";
import type { PrivacyRequest } from "@prisma/client";
import type {
  AdminPrivacyRequest,
  PrivacyRepository,
} from "./Privacy.repository";
import type {
  AdminPrivacyRequestsQuery,
  AdminUpdatePrivacyRequestBody,
  CreatePrivacyRequestBody,
  UpdateConsentBody,
} from "./Privacy.schemas";

export const PRIVACY_EXPORT_FORMAT_VERSION = "1.0";

export interface ConsentState {
  marketingEmail: {
    granted: boolean;
    policyVersion: string | null;
    updatedAt: Date | null;
  };
  privacyNoticeAcknowledged: {
    acknowledged: boolean;
    policyVersion: string | null;
    updatedAt: Date | null;
  };
}

/** Shape returned to the data subject. Internal admin fields are deliberately omitted. */
export interface UserPrivacyRequest {
  id: number;
  type: string;
  status: string;
  details: string;
  userNote: string | null;
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;
}

export interface PrivacyExport {
  filename: string;
  data: Record<string, unknown>;
}

/** Strips admin-only fields before a request is returned to its owner. */
export function toUserPrivacyRequest(request: PrivacyRequest): UserPrivacyRequest {
  return {
    id: request.id,
    type: request.type,
    status: request.status,
    details: request.details,
    userNote: request.userNote,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
    completedAt: request.completedAt,
  };
}

/** Keeps the newest consent row per type (the repository returns newest first). */
export function summarizeConsents(
  consents: ReadonlyArray<{
    consentType: string;
    granted: boolean;
    policyVersion: string;
    createdAt: Date;
  }>,
): ConsentState {
  const marketing = consents.find((row) => row.consentType === "marketing_email");
  const acknowledged = consents.find((row) => row.consentType === "privacy_notice_acknowledged");

  return {
    marketingEmail: {
      granted: marketing?.granted ?? false,
      policyVersion: marketing?.policyVersion ?? null,
      updatedAt: marketing?.createdAt ?? null,
    },
    privacyNoticeAcknowledged: {
      acknowledged: acknowledged?.granted ?? false,
      policyVersion: acknowledged?.policyVersion ?? null,
      updatedAt: acknowledged?.createdAt ?? null,
    },
  };
}

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const text = value instanceof Date ? value.toISOString() : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Flat CSV representation of the JSON export. It is a convenience view; the
 * JSON export remains the authoritative complete record.
 */
export function exportToCsv(data: Record<string, unknown>): string {
  const rows: string[][] = [["category", "item", "field", "value"]];

  const pushValue = (
    category: string,
    item: string,
    field: string,
    value: unknown,
  ): void => {
    if (value === null || value === undefined) {
      rows.push([category, item, field, ""]);
      return;
    }
    if (value instanceof Date || typeof value !== "object") {
      rows.push([category, item, field, csvCell(value)]);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((entry, index) =>
        pushValue(category, item ? `${item}.${index + 1}` : String(index + 1), field, entry),
      );
      return;
    }
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      pushValue(category, item, field ? `${field}.${key}` : key, nested);
    }
  };

  for (const [category, value] of Object.entries(data)) {
    pushValue(category, "", "", value);
  }
  return `${rows.map((row) => row.join(",")).join("\r\n")}\r\n`;
}

/**
 * Privacy domain logic: consent state, data export and request workflow.
 * No Express types and no Prisma here.
 */
export class PrivacyService {
  constructor(private readonly repository: PrivacyRepository) {}

  async getConsentState(userId: string): Promise<ConsentState> {
    return summarizeConsents(await this.repository.findConsents(userId));
  }

  /**
   * Updates marketing consent and, when supplied, records the privacy-notice
   * acknowledgement required for provider sign-up. Acknowledgement rows are
   * append-only evidence: an existing acknowledgement is never duplicated or
   * withdrawn by this method.
   */
  async updateConsents(
    userId: string,
    input: UpdateConsentBody,
    now: Date = new Date(),
  ): Promise<ConsentState> {
    const current = await this.getConsentState(userId);
    const source = input.privacyAcknowledged === undefined
      ? "privacy_dashboard"
      : "oauth_onboarding";
    const rows: Array<{
      userId: string;
      consentType: string;
      granted: boolean;
      policyVersion: string;
      source: string;
      withdrawnAt?: Date | null;
    }> = [];

    if (input.privacyAcknowledged && !current.privacyNoticeAcknowledged.acknowledged) {
      rows.push({
        userId,
        consentType: "privacy_notice_acknowledged",
        granted: true,
        policyVersion: input.policyVersion,
        source,
      });
    }

    rows.push({
      userId,
      consentType: "marketing_email",
      granted: input.marketingEmail,
      policyVersion: input.policyVersion,
      source,
      withdrawnAt: input.marketingEmail ? null : now,
    });

    await this.repository.createConsents(rows);
    return this.getConsentState(userId);
  }

  async createRequest(userId: string, input: CreatePrivacyRequestBody): Promise<UserPrivacyRequest> {
    const request = await this.repository.createRequest({
      userId,
      type: input.type,
      status: "submitted",
      details: input.details,
    });
    return toUserPrivacyRequest(request);
  }

  async listMyRequests(userId: string): Promise<UserPrivacyRequest[]> {
    const requests = await this.repository.findRequestsByUser(userId);
    return requests.map(toUserPrivacyRequest);
  }

  async getMyRequest(userId: string, id: number): Promise<UserPrivacyRequest> {
    const request = await this.repository.findRequestForUser(id, userId);
    if (!request) throw new NotFoundError("Privacy request not found");
    return toUserPrivacyRequest(request);
  }

  listAdminRequests(query: AdminPrivacyRequestsQuery): Promise<AdminPrivacyRequest[]> {
    return this.repository.findRequestsForAdmin(query);
  }

  async updateAdminRequest(
    id: number,
    input: AdminUpdatePrivacyRequestBody,
    now: Date = new Date(),
  ): Promise<AdminPrivacyRequest> {
    const existing = await this.repository.findRequestById(id);
    if (!existing) throw new NotFoundError("Privacy request not found");

    const isTerminal = input.status === "completed" || input.status === "rejected";
    const data: {
      status?: string;
      userNote?: string | null;
      internalNote?: string | null;
      actionTaken?: string | null;
      completedAt?: Date | null;
    } = {};

    if (input.status !== undefined) {
      data.status = input.status;
      data.completedAt = isTerminal ? now : null;
    }
    if (input.userNote !== undefined) data.userNote = input.userNote || null;
    if (input.internalNote !== undefined) data.internalNote = input.internalNote || null;
    if (input.actionTaken !== undefined) data.actionTaken = input.actionTaken || null;

    return this.repository.updateRequest(id, data);
  }

  /**
   * Builds a self-service export scoped to the authenticated user. The email is
   * taken from the verified token; it is never accepted from the request.
   */
  async exportData(userId: string, email: string | undefined): Promise<PrivacyExport> {
    const user = await this.repository.findUserForExport(userId);
    if (!user) throw new NotFoundError("User not found");

    const generatedAt = new Date();
    const data = {
      export: {
        formatVersion: PRIVACY_EXPORT_FORMAT_VERSION,
        generatedAt,
        source: "DinoProject self-service privacy dashboard",
        note:
          "This file contains the personal information DinoProject holds about the authenticated account. " +
          "It excludes credentials, authentication tokens, payment credentials and other users' data.",
      },
      account: {
        id: user.id,
        name: user.name,
        email: email ?? null,
        role: user.role,
        createdAt: user.createdAt,
        profile: {
          bio: user.bio,
          profilePictureUrl: user.profilePic,
        },
      },
      subscription: user.subscription
        ? {
            plan: user.subscription.plan,
            status: user.subscription.status,
            startDate: user.subscription.startDate,
            endDate: user.subscription.endDate,
            createdAt: user.subscription.createdAt,
          }
        : null,
      payments: user.paypalOrders.map((order) => ({
        plan: order.plan,
        amount: order.amount.toString(),
        status: order.status,
        createdAt: order.createdAt,
      })),
      quizScores: user.scores.map((score) => ({
        quizTitle: score.quiz.title,
        score: score.score,
        completedAt: score.completedAt,
      })),
      favourites: user.favorites.map((favorite) => ({
        dinosaurName: favorite.dinosaur.name,
        species: favorite.dinosaur.species,
        addedAt: favorite.createdAt,
      })),
      forumPosts: user.forumPosts.map((post) => ({
        title: post.title,
        content: post.content,
        category: post.category.name,
        categorySlug: post.category.slug,
        isPinned: post.isPinned,
        isLocked: post.isLocked,
        viewCount: post.viewCount,
        replyCount: post.replyCount,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
      })),
      forumReplies: user.forumReplies.map((reply) => ({
        postTitle: reply.post.title,
        content: reply.content,
        isSolution: reply.isSolution,
        createdAt: reply.createdAt,
        updatedAt: reply.updatedAt,
      })),
      privacyConsents: user.privacyConsents.map((consent) => ({
        type: consent.consentType,
        granted: consent.granted,
        policyVersion: consent.policyVersion,
        source: consent.source,
        createdAt: consent.createdAt,
        withdrawnAt: consent.withdrawnAt,
      })),
      privacyRequests: user.privacyRequests.map((request) => ({
        type: request.type,
        status: request.status,
        details: request.details,
        responseToYou: request.userNote,
        createdAt: request.createdAt,
        updatedAt: request.updatedAt,
        completedAt: request.completedAt,
      })),
      notStoredByDinoProject: [
        "Your password. Supabase Auth stores a password hash; DinoProject never receives it.",
        "Payment card or bank details. PayPal processes payments directly.",
        "DinoBot conversation history. Chat messages are processed to answer the question and are not saved in the DinoProject database.",
        "Browser-only preferences and the local session cache. These stay in your browser.",
      ],
      excludedFromThisExport: [
        {
          item: "Password hashes, access tokens, refresh tokens and API keys",
          reason: "Security credentials must never be disclosed.",
        },
        {
          item: "PayPal subscription and order identifiers",
          reason:
            "Third-party payment references are not required for access and are withheld to reduce misuse risk. Subscription plan, amount, status and dates are included.",
        },
        {
          item: "Internal administrative notes and action logs on privacy requests",
          reason: "These are internal records. The response written for you is included as responseToYou.",
        },
        {
          item: "Other users' content, including replies to your forum posts",
          reason: "The export must not disclose another person's information.",
        },
        {
          item: "Hosting-provider logs and backups",
          reason:
            "These are held by the hosting providers under their own retention settings and are not directly exportable by DinoProject.",
        },
      ],
    };

    const filename = `dinoproject-personal-data-${generatedAt.toISOString().slice(0, 10)}.json`;
    return { filename, data };
  }
}
