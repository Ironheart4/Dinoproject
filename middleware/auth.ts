import type { NextFunction, Request, Response } from "express";
import { logger } from "../core/logger";
import { DELETED_ACCOUNT_ROLE } from "../core/types";
import type { AuthProvider } from "../infrastructure/auth/AuthProvider";
import { defaultDisplayName, DELETED_ACCOUNT_MESSAGE } from "../modules/auth/Auth.service";
import type { AuthRepository } from "../modules/auth/Auth.repository";

/**
 * Bearer-token authentication. Verifies the token with the auth provider, then loads (or creates on
 * first sight) the matching profile row and exposes it as `req.user`.
 * Responses: 401 `No token provided` / `Invalid token`, 503 when the profile lookup fails.
 */
type AuthProfileStore = Pick<AuthRepository, "findOrCreateUser"> &
  Partial<Pick<AuthRepository, "recordMetadataConsentIfMissing" | "backfillMissingName">>;

/**
 * Route-scoped marker set by the account-deletion retry route before auth runs.
 * All other authenticated routes reject a `deleted` tombstone.
 */
export const ALLOW_DELETED_ACCOUNT_LOCAL = "allowDeletedAccount";

export function createAuthMiddleware(
  authProvider: AuthProvider,
  users: AuthProfileStore,
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      res.status(401).json({ error: "No token provided" });
      return;
    }

    let authUser;
    try {
      authUser = await authProvider.getUser(token);
    } catch (error) {
      logger.error("Auth middleware error", { message: String(error) });
      res.status(401).json({ error: "Invalid token" });
      return;
    }
    if (!authUser) {
      logger.warn("Token verification failed");
      res.status(401).json({ error: "Invalid token" });
      return;
    }

    try {
      const profile = await users.findOrCreateUser({
        id: authUser.id,
        name: defaultDisplayName(authUser),
        role: "user",
      });

      // A partially failed account deletion leaves a de-identified tombstone
      // while the Supabase identity may still exist. Only the account-deletion
      // retry route may use it, and no tombstone may restore its name or
      // recreate privacy consent evidence.
      if (profile.role === DELETED_ACCOUNT_ROLE) {
        if (res.locals[ALLOW_DELETED_ACCOUNT_LOCAL] !== true) {
          res.status(401).json({ error: DELETED_ACCOUNT_MESSAGE });
          return;
        }
        req.user = { id: profile.id, name: profile.name, role: profile.role, email: authUser.email };
        next();
        return;
      }

      // A trigger-created profile may have no display name when the provider
      // supplies no metadata. Fill only a missing name from the verified Auth
      // user; an existing name is never overwritten.
      let displayName = profile.name;
      if (!displayName?.trim() && authUser.name && users.backfillMissingName) {
        try {
          displayName = (await users.backfillMissingName(profile.id, authUser.name)) ?? displayName;
        } catch (error) {
          logger.error("Failed to backfill missing profile name", {
            userId: profile.id,
            message: String(error),
          });
        }
      }

      // Email-confirmation registrations cannot call the authenticated register
      // route yet. Copy any privacy evidence from Supabase metadata once, without
      // ever overwriting existing consent rows or profile fields.
      if (authUser.privacyMetadata && users.recordMetadataConsentIfMissing) {
        try {
          await users.recordMetadataConsentIfMissing(profile.id, authUser.privacyMetadata);
        } catch (error) {
          logger.error("Failed to sync registration privacy evidence", {
            userId: profile.id,
            message: String(error),
          });
        }
      }

      req.user = { id: profile.id, name: displayName, role: profile.role, email: authUser.email };
      next();
    } catch (error) {
      logger.error("Local user lookup failed during authentication", { message: String(error) });
      res.status(503).json({ error: "User profile service unavailable" });
    }
  };
}
