import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import type { RequestHandler } from "express";
import { validateRequest } from "../../middleware/validateRequest";
import { PrivacyController } from "./Privacy.controller";
import { PrivacyRepository } from "./Privacy.repository";
import {
  adminPrivacyRequestsQuerySchema,
  adminUpdatePrivacyRequestBodySchema,
  createPrivacyRequestBodySchema,
  privacyEmptyQuerySchema,
  privacyExportQuerySchema,
  privacyRequestParamsSchema,
  updateConsentBodySchema,
} from "./Privacy.schemas";
import { PrivacyService } from "./Privacy.service";

export interface PrivacyRouterDeps {
  getPrisma: () => PrismaClient | undefined;
  authMiddleware: RequestHandler;
  adminMiddleware: RequestHandler;
}

/**
 * Privacy routes. Every route requires authentication; admin routes add the
 * role check. The data subject is always the authenticated user.
 */
export function createPrivacyRouter(deps: PrivacyRouterDeps): Router {
  const repository = new PrivacyRepository(deps.getPrisma);
  const service = new PrivacyService(repository);
  const controller = new PrivacyController(service);

  const router = Router();

  router.get(
    "/api/privacy/consents",
    deps.authMiddleware,
    validateRequest(privacyEmptyQuerySchema, "query"),
    controller.getConsents,
  );
  router.put(
    "/api/privacy/consents",
    deps.authMiddleware,
    validateRequest(updateConsentBodySchema, "body", "Invalid privacy preference"),
    controller.updateConsents,
  );

  router.get(
    "/api/privacy/export",
    deps.authMiddleware,
    validateRequest(privacyExportQuerySchema, "query"),
    controller.exportData,
  );

  router.get(
    "/api/privacy/requests",
    deps.authMiddleware,
    validateRequest(privacyEmptyQuerySchema, "query"),
    controller.listMyRequests,
  );
  router.post(
    "/api/privacy/requests",
    deps.authMiddleware,
    validateRequest(createPrivacyRequestBodySchema, "body", "Invalid privacy request"),
    controller.createRequest,
  );
  router.get(
    "/api/privacy/requests/:id",
    deps.authMiddleware,
    validateRequest(privacyRequestParamsSchema, "params"),
    controller.getMyRequest,
  );

  router.get(
    "/api/privacy/admin/requests",
    deps.authMiddleware,
    deps.adminMiddleware,
    validateRequest(adminPrivacyRequestsQuerySchema, "query"),
    controller.adminListRequests,
  );
  router.patch(
    "/api/privacy/admin/requests/:id",
    deps.authMiddleware,
    deps.adminMiddleware,
    validateRequest(privacyRequestParamsSchema, "params"),
    validateRequest(
      adminUpdatePrivacyRequestBodySchema,
      "body",
      "Invalid privacy request update",
    ),
    controller.adminUpdateRequest,
  );

  return router;
}
