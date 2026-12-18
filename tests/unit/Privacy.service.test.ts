import { describe, expect, it, vi } from "vitest";
import type { PrivacyRepository } from "../../modules/privacy/Privacy.repository";
import { PrivacyService } from "../../modules/privacy/Privacy.service";

function mockRepository(overrides: Partial<PrivacyRepository> = {}): PrivacyRepository {
  return {
    findConsents: vi.fn().mockResolvedValue([]),
    createConsents: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as PrivacyRepository;
}

const existingAcknowledgement = {
  userId: "u1",
  consentType: "privacy_notice_acknowledged",
  granted: true,
  policyVersion: "2026-11-26",
  source: "oauth_onboarding",
  createdAt: new Date("2026-11-26T10:00:00Z"),
  withdrawnAt: null,
};

describe("PrivacyService.updateConsents", () => {
  it("records the privacy acknowledgement and marketing choice after OAuth onboarding", async () => {
    const createConsents = vi.fn().mockResolvedValue(undefined);
    const service = new PrivacyService(mockRepository({ createConsents }));

    await service.updateConsents("u1", {
      marketingEmail: true,
      policyVersion: "2026-11-26",
      privacyAcknowledged: true,
    });

    expect(createConsents).toHaveBeenCalledWith([
      {
        userId: "u1",
        consentType: "privacy_notice_acknowledged",
        granted: true,
        policyVersion: "2026-11-26",
        source: "oauth_onboarding",
      },
      {
        userId: "u1",
        consentType: "marketing_email",
        granted: true,
        policyVersion: "2026-11-26",
        source: "oauth_onboarding",
        withdrawnAt: null,
      },
    ]);
  });

  it("does not duplicate an existing acknowledgement or withdraw it", async () => {
    const createConsents = vi.fn().mockResolvedValue(undefined);
    const service = new PrivacyService(
      mockRepository({
        findConsents: vi.fn().mockResolvedValue([existingAcknowledgement]),
        createConsents,
      }),
    );

    await service.updateConsents("u1", {
      marketingEmail: false,
      policyVersion: "2026-11-26",
      privacyAcknowledged: true,
    });

    expect(createConsents).toHaveBeenCalledWith([
      expect.objectContaining({
        consentType: "marketing_email",
        granted: false,
        source: "oauth_onboarding",
        withdrawnAt: expect.any(Date),
      }),
    ]);
  });

  it("keeps dashboard preference updates separate from onboarding evidence", async () => {
    const createConsents = vi.fn().mockResolvedValue(undefined);
    const service = new PrivacyService(mockRepository({ createConsents }));

    await service.updateConsents("u1", {
      marketingEmail: false,
      policyVersion: "2026-11-26",
    });

    expect(createConsents).toHaveBeenCalledWith([
      expect.objectContaining({
        consentType: "marketing_email",
        granted: false,
        source: "privacy_dashboard",
      }),
    ]);
  });
});
