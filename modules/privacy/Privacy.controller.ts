import type { Request, Response } from "express";
import { asyncHandler } from "../../core/asyncHandler";
import { UnauthorizedError } from "../../core/errors";
import type {
  AdminPrivacyRequestsQuery,
  AdminUpdatePrivacyRequestBody,
  CreatePrivacyRequestBody,
  UpdateConsentBody,
} from "./Privacy.schemas";
import { exportToCsv, type PrivacyService } from "./Privacy.service";

/**
 * HTTP adapter for privacy preferences, exports and requests. All user routes
 * derive the data subject from `req.user` (the verified JWT), never from input.
 */
export class PrivacyController {
  constructor(private readonly service: PrivacyService) {}

  getConsents = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = requireUserId(req);
    res.json(await this.service.getConsentState(userId));
  });

  updateConsents = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = requireUserId(req);
    res.json(await this.service.updateMarketingConsent(userId, req.body as UpdateConsentBody));
  });

  exportData = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = requireUserId(req);
    const { format = "json" } = req.query as unknown as { format?: "json" | "csv" };
    const result = await this.service.exportData(userId, req.user?.email);
    const filename = format === "csv"
      ? result.filename.replace(/\.json$/, ".csv")
      : result.filename;

    res.setHeader(
      "Content-Type",
      format === "csv" ? "text/csv; charset=utf-8" : "application/json; charset=utf-8",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.setHeader("Pragma", "no-cache");
    res.status(200).send(
      format === "csv"
        ? `\uFEFF${exportToCsv(result.data)}`
        : JSON.stringify(result.data, null, 2),
    );
  });

  createRequest = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = requireUserId(req);
    const request = await this.service.createRequest(
      userId,
      req.body as CreatePrivacyRequestBody,
    );
    res.status(201).json(request);
  });

  listMyRequests = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = requireUserId(req);
    res.json(await this.service.listMyRequests(userId));
  });

  getMyRequest = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = requireUserId(req);
    const { id } = req.params as unknown as { id: number };
    res.json(await this.service.getMyRequest(userId, id));
  });

  adminListRequests = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as AdminPrivacyRequestsQuery;
    res.json(await this.service.listAdminRequests(query));
  });

  adminUpdateRequest = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params as unknown as { id: number };
    const updated = await this.service.updateAdminRequest(
      id,
      req.body as AdminUpdatePrivacyRequestBody,
    );
    res.json(updated);
  });
}

function requireUserId(req: Request): string {
  const userId = req.user?.id;
  if (!userId) throw new UnauthorizedError("Authentication required");
  return userId;
}
