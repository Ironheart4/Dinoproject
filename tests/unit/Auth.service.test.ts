import { describe, expect, it, vi } from "vitest";
import { BadRequestError, InternalError, NotFoundError, UnauthorizedError } from "../../core/errors";
import type { AuthProvider } from "../../infrastructure/auth/AuthProvider";
import type { StorageProvider } from "../../infrastructure/storage/StorageProvider";
import type { AuthRepository, UserWithSubscription } from "../../modules/auth/Auth.repository";
import {
  AuthService,
  defaultDisplayName,
  hasActivePaidSubscription,
} from "../../modules/auth/Auth.service";

function mockProvider(overrides: Partial<AuthProvider> = {}): AuthProvider {
  return {
    signUp: vi.fn().mockResolvedValue({ userId: "u1", email: "a@b.c" }),
    signIn: vi.fn().mockResolvedValue({
      userId: "u1",
      email: "a@b.c",
      nameFromMetadata: undefined,
      accessToken: "at",
      refreshToken: "rt",
    }),
    refresh: vi.fn().mockResolvedValue({ accessToken: "at2", refreshToken: "rt2" }),
    getUser: vi.fn(),
    userExists: vi.fn().mockResolvedValue(false),
    deleteUser: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function mockRepository(overrides: Partial<AuthRepository> = {}): AuthRepository {
  return {
    findOrCreateUser: vi.fn().mockImplementation(async (d: { id: string; name: string; role: string }) => d),
    findUserWithSubscription: vi.fn().mockResolvedValue(null),
    findUserById: vi.fn(),
    countAdmins: vi.fn().mockResolvedValue(1),
    withAccountDeletionLock: vi.fn().mockImplementation((operation: () => Promise<unknown>) => operation()),
    deleteAccountData: vi.fn().mockResolvedValue(undefined),
    clearProfilePicture: vi.fn().mockResolvedValue(undefined),
    recordRegistrationConsent: vi.fn().mockResolvedValue(undefined),
    recordMetadataConsentIfMissing: vi.fn().mockResolvedValue(false),
    ...overrides,
  } as unknown as AuthRepository;
}

function mockStorage(overrides: Partial<StorageProvider> = {}): StorageProvider {
  return {
    uploadPublicImage: vi.fn(),
    removeObject: vi.fn().mockResolvedValue(undefined),
    publicUrlToObjectPath: vi.fn().mockReturnValue("u1/avatar.png"),
    ...overrides,
  };
}

function buildService(
  provider: AuthProvider = mockProvider(),
  repository: AuthRepository = mockRepository(),
  storage: StorageProvider = mockStorage(),
): AuthService {
  return new AuthService(provider, repository, storage);
}

describe("defaultDisplayName", () => {
  it("prefers the name, then the email prefix, then a generic name", () => {
    expect(defaultDisplayName({ name: "Ayo", email: "x@y.z" })).toBe("Ayo");
    expect(defaultDisplayName({ email: "ayo@y.z" })).toBe("ayo");
    expect(defaultDisplayName({})).toBe("User");
  });
});

describe("AuthService.register", () => {
  it("creates or reuses the profile with the default user role", async () => {
    const repository = mockRepository();
    const result = await buildService(mockProvider(), repository).register({
      name: "Ayo",
      email: "a@b.c",
      password: "secret1",
    });
    expect(repository.findOrCreateUser).toHaveBeenCalledWith({ id: "u1", name: "Ayo", role: "user" });
    expect(result).toMatchObject({ id: "u1", name: "Ayo", email: "a@b.c" });
    expect(result.message).toContain("check your email");
  });

  it("uses the verified Auth UUID when the browser already has a session", async () => {
    const provider = mockProvider({
      getUser: vi.fn().mockResolvedValue({ id: "auth-uuid", email: "verified@b.c" }),
    });
    const repository = mockRepository();
    const result = await buildService(provider, repository).register(
      { name: "Ayo", email: "form@b.c", password: "secret1" },
      "access-token",
    );

    expect(provider.signUp).not.toHaveBeenCalled();
    expect(repository.findOrCreateUser).toHaveBeenCalledWith({
      id: "auth-uuid",
      name: "Ayo",
      role: "user",
    });
    expect(result).toMatchObject({ id: "auth-uuid", email: "verified@b.c", message: "Registration successful!" });
  });

  it("rejects an invalid session token instead of trusting the form email", async () => {
    const provider = mockProvider({ getUser: vi.fn().mockResolvedValue(null) });
    await expect(
      buildService(provider, mockRepository()).register(
        { name: "A", email: "a@b.c", password: "secret1" },
        "bad-token",
      ),
    ).rejects.toThrow(UnauthorizedError);
  });

  it("keeps an existing profile (including its role) when the trigger already created it", async () => {
    const repository = mockRepository({
      findOrCreateUser: vi.fn().mockResolvedValue({ id: "u1", name: "Existing", role: "admin" }),
    });
    const result = await buildService(mockProvider(), repository).register({
      name: "Ayo",
      email: "a@b.c",
      password: "secret1",
    });
    expect(result).toMatchObject({ id: "u1", name: "Existing" });
  });

  it("rejects a deleted tombstone instead of restoring registration evidence", async () => {
    const repository = mockRepository({
      findOrCreateUser: vi.fn().mockResolvedValue({ id: "u1", name: null, role: "deleted" }),
    });
    await expect(
      buildService(mockProvider(), repository).register({
        name: "Ayo",
        email: "a@b.c",
        password: "secret1",
      }),
    ).rejects.toThrow("Account has been deleted");
    expect(repository.recordRegistrationConsent).not.toHaveBeenCalled();
  });

  it("propagates provider errors (such as an existing email)", async () => {
    const provider = mockProvider({ signUp: vi.fn().mockRejectedValue(new BadRequestError("User already registered")) });
    await expect(
      buildService(provider, mockRepository()).register({ name: "A", email: "a@b.c", password: "secret1" }),
    ).rejects.toThrow("User already registered");
  });
});

describe("AuthService.login", () => {
  it("returns tokens and the profile, creating the profile from the email prefix when needed", async () => {
    const repository = mockRepository();
    const result = await buildService(mockProvider(), repository).login({ email: "ayo@b.c", password: "x" });
    expect(repository.findOrCreateUser).toHaveBeenCalledWith({ id: "u1", name: "ayo", role: "user" });
    expect(result).toEqual({
      token: "at",
      refreshToken: "rt",
      user: { id: "u1", name: "ayo", email: "a@b.c", role: "user" },
    });
  });

  it("propagates invalid credentials", async () => {
    const provider = mockProvider({ signIn: vi.fn().mockRejectedValue(new UnauthorizedError("Invalid credentials")) });
    await expect(buildService(provider, mockRepository()).login({ email: "a@b.c", password: "x" })).rejects.toThrow(
      UnauthorizedError,
    );
  });

  it("rejects a deleted tombstone instead of restoring consent metadata", async () => {
    const provider = mockProvider({
      signIn: vi.fn().mockResolvedValue({
        userId: "u1",
        email: "a@b.c",
        nameFromMetadata: undefined,
        accessToken: "at",
        refreshToken: "rt",
        privacyMetadata: {
          privacyNoticeVersion: "2026-12-18",
          privacyAcknowledged: true,
          marketingConsent: true,
        },
      }),
    });
    const repository = mockRepository({
      findOrCreateUser: vi.fn().mockResolvedValue({ id: "u1", name: null, role: "deleted" }),
    });

    await expect(
      buildService(provider, repository).login({ email: "a@b.c", password: "x" }),
    ).rejects.toThrow("Account has been deleted");
    expect(repository.recordMetadataConsentIfMissing).not.toHaveBeenCalled();
  });
});

describe("AuthService.logout / refresh / me", () => {
  it("returns a stateless logout acknowledgement", async () => {
    const service = buildService(mockProvider(), mockRepository());
    await expect(service.logout()).resolves.toEqual({ message: "Logged out successfully" });
  });

  it("refresh returns the new token pair", async () => {
    const service = buildService(mockProvider(), mockRepository());
    await expect(service.refresh("rt")).resolves.toEqual({ token: "at2", refreshToken: "rt2" });
  });

  it("me throws NotFoundError for an unknown user and returns the subscription as stored", async () => {
    await expect(buildService(mockProvider(), mockRepository()).me("u1", "a@b.c")).rejects.toThrow(NotFoundError);

    const user = { id: "u1", name: "Ayo", role: "admin", createdAt: new Date(), subscription: null };
    const service = buildService(
      mockProvider(),
      mockRepository({ findUserWithSubscription: vi.fn().mockResolvedValue(user) }),
    );
    await expect(service.me("u1", "a@b.c")).resolves.toMatchObject({ role: "admin", subscription: null, email: "a@b.c" });
  });
});

const PROFILE_PIC = "https://x.supabase.co/storage/v1/object/public/pics/u1/avatar.png";

function subscriptionRow(
  overrides: Partial<NonNullable<UserWithSubscription["subscription"]>> = {},
): NonNullable<UserWithSubscription["subscription"]> {
  return {
    id: 1,
    userId: "u1",
    plan: "premium",
    status: "active",
    startDate: new Date("2026-12-01T00:00:00Z"),
    endDate: new Date("2027-01-01T00:00:00Z"),
    paypalSubscriptionId: null,
    paypalOrderId: "ORDER-1",
    createdAt: new Date("2026-12-01T00:00:00Z"),
    ...overrides,
  };
}

function userWithSubscription(overrides: Partial<UserWithSubscription> = {}): UserWithSubscription {
  return {
    id: "u1",
    name: "Ayo",
    bio: "Dino fan",
    profilePic: PROFILE_PIC,
    role: "user",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    subscription: null,
    ...overrides,
  };
}

describe("hasActivePaidSubscription", () => {
  const now = Date.UTC(2026, 11, 18);

  it("treats active premium and donor plans with a future or open end date as active paid", () => {
    expect(
      hasActivePaidSubscription(
        { plan: "premium", status: "active", endDate: new Date(now + 60_000) },
        now,
      ),
    ).toBe(true);
    expect(
      hasActivePaidSubscription({ plan: "donor", status: "active", endDate: null }, now),
    ).toBe(true);
  });

  it("does not treat free, cancelled, expired or past-due plans as active paid", () => {
    expect(
      hasActivePaidSubscription(
        { plan: "free", status: "active", endDate: new Date(now + 60_000) },
        now,
      ),
    ).toBe(false);
    expect(
      hasActivePaidSubscription(
        { plan: "premium", status: "cancelled", endDate: new Date(now + 60_000) },
        now,
      ),
    ).toBe(false);
    expect(
      hasActivePaidSubscription(
        { plan: "donor", status: "expired", endDate: new Date(now - 60_000) },
        now,
      ),
    ).toBe(false);
    expect(
      hasActivePaidSubscription(
        { plan: "premium", status: "active", endDate: new Date(now - 60_000) },
        now,
      ),
    ).toBe(false);
    expect(hasActivePaidSubscription(null, now)).toBe(false);
  });
});

describe("AuthService.deleteAccount", () => {
  it("cleans private data and the profile picture before verifying Auth deletion", async () => {
    const provider = mockProvider();
    const repository = mockRepository({
      findUserWithSubscription: vi.fn().mockResolvedValue(userWithSubscription()),
    });
    const storage = mockStorage();

    await expect(buildService(provider, repository, storage).deleteAccount("u1")).resolves.toEqual({
      message: "Account deleted successfully",
    });

    expect(repository.deleteAccountData).toHaveBeenCalledWith("u1");
    expect(storage.publicUrlToObjectPath).toHaveBeenCalledWith(PROFILE_PIC);
    expect(storage.removeObject).toHaveBeenCalledWith("u1/avatar.png");
    expect(repository.clearProfilePicture).toHaveBeenCalledWith("u1");
    expect(provider.deleteUser).toHaveBeenCalledWith("u1");
    expect(provider.userExists).toHaveBeenCalledWith("u1");
  });

  it("skips storage when the profile has no picture", async () => {
    const provider = mockProvider();
    const repository = mockRepository({
      findUserWithSubscription: vi
        .fn()
        .mockResolvedValue(userWithSubscription({ profilePic: null })),
    });
    const storage = mockStorage();

    await buildService(provider, repository, storage).deleteAccount("u1");

    expect(storage.publicUrlToObjectPath).not.toHaveBeenCalled();
    expect(storage.removeObject).not.toHaveBeenCalled();
  });

  it("treats a missing profile as a completed retry only when Auth is also absent", async () => {
    const provider = mockProvider();
    const repository = mockRepository({ findUserWithSubscription: vi.fn().mockResolvedValue(null) });

    await expect(buildService(provider, repository).deleteAccount("missing")).resolves.toEqual({
      message: "Account deleted successfully",
    });
    expect(repository.deleteAccountData).not.toHaveBeenCalled();
    expect(provider.deleteUser).not.toHaveBeenCalled();

    const activeIdentity = mockProvider({ userExists: vi.fn().mockResolvedValue(true) });
    await expect(buildService(activeIdentity, repository).deleteAccount("missing")).rejects.toThrow(
      NotFoundError,
    );
  });

  it("blocks deletion of the last admin account", async () => {
    const provider = mockProvider();
    const repository = mockRepository({
      findUserWithSubscription: vi
        .fn()
        .mockResolvedValue(userWithSubscription({ role: "admin" })),
      countAdmins: vi.fn().mockResolvedValue(1),
    });

    await expect(buildService(provider, repository).deleteAccount("u1")).rejects.toThrow(
      BadRequestError,
    );
    expect(repository.deleteAccountData).not.toHaveBeenCalled();
    expect(provider.deleteUser).not.toHaveBeenCalled();
  });

  it("allows an admin to delete when another admin remains", async () => {
    const provider = mockProvider();
    const repository = mockRepository({
      findUserWithSubscription: vi
        .fn()
        .mockResolvedValue(userWithSubscription({ role: "admin" })),
      countAdmins: vi.fn().mockResolvedValue(2),
    });

    await expect(buildService(provider, repository).deleteAccount("u1")).resolves.toEqual({
      message: "Account deleted successfully",
    });
  });

  it("blocks deletion while a paid subscription is active", async () => {
    const provider = mockProvider();
    const repository = mockRepository({
      findUserWithSubscription: vi.fn().mockResolvedValue(
        userWithSubscription({
          subscription: subscriptionRow({ endDate: new Date(Date.now() + 60_000) }),
        }),
      ),
    });
    const storage = mockStorage();

    await expect(buildService(provider, repository, storage).deleteAccount("u1")).rejects.toThrow(
      "Cancel your active paid subscription in PayPal before deleting your account.",
    );
    expect(repository.deleteAccountData).not.toHaveBeenCalled();
    expect(storage.removeObject).not.toHaveBeenCalled();
    expect(provider.deleteUser).not.toHaveBeenCalled();
  });

  it("allows deletion when the paid subscription is cancelled or past its end date", async () => {
    for (const subscription of [
      subscriptionRow({ status: "cancelled" }),
      subscriptionRow({ endDate: new Date(Date.now() - 60_000) }),
    ]) {
      const provider = mockProvider();
      const repository = mockRepository({
        findUserWithSubscription: vi
          .fn()
          .mockResolvedValue(userWithSubscription({ subscription })),
      });

      await expect(buildService(provider, repository).deleteAccount("u1")).resolves.toEqual({
        message: "Account deleted successfully",
      });
      expect(provider.deleteUser).toHaveBeenCalledWith("u1");
    }
  });

  it("leaves an idempotent tombstone when Auth deletion fails and allows a retry", async () => {
    const provider = mockProvider({
      deleteUser: vi
        .fn()
        .mockRejectedValueOnce(new Error("auth unavailable"))
        .mockResolvedValue(undefined),
      userExists: vi.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false),
    });
    const repository = mockRepository({
      findUserWithSubscription: vi.fn().mockResolvedValue(userWithSubscription()),
    });

    await expect(buildService(provider, repository).deleteAccount("u1")).rejects.toThrow(
      "auth unavailable",
    );
    await expect(buildService(provider, repository).deleteAccount("u1")).resolves.toEqual({
      message: "Account deleted successfully",
    });
    expect(repository.deleteAccountData).toHaveBeenCalledTimes(2);
    expect(provider.deleteUser).toHaveBeenCalledTimes(2);
  });

  it("aborts before Auth deletion when profile picture removal fails", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const provider = mockProvider();
    const repository = mockRepository({
      findUserWithSubscription: vi.fn().mockResolvedValue(userWithSubscription()),
    });
    const storage = mockStorage({
      removeObject: vi.fn().mockRejectedValue(new Error("storage unavailable")),
    });

    await expect(buildService(provider, repository, storage).deleteAccount("u1")).rejects.toThrow(
      "storage unavailable",
    );
    expect(repository.deleteAccountData).toHaveBeenCalledWith("u1");
    expect(repository.clearProfilePicture).not.toHaveBeenCalled();
    expect(provider.deleteUser).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it("does not claim success if the Auth identity remains after deletion", async () => {
    const provider = mockProvider({ userExists: vi.fn().mockResolvedValue(true) });
    const repository = mockRepository({
      findUserWithSubscription: vi.fn().mockResolvedValue(userWithSubscription({ profilePic: null })),
    });

    await expect(buildService(provider, repository).deleteAccount("u1")).rejects.toThrow(InternalError);
  });

  it("serializes simultaneous deletion requests for the same account", async () => {
    let tail = Promise.resolve();
    const withAccountDeletionLock = vi.fn(async (operation: () => Promise<unknown>) => {
      const previous = tail;
      let release!: () => void;
      tail = new Promise<void>((resolve) => {
        release = resolve;
      });
      await previous;
      try {
        return await operation();
      } finally {
        release();
      }
    });

    let markDataStarted!: () => void;
    const dataStarted = new Promise<void>((resolve) => {
      markDataStarted = resolve;
    });
    let continueData!: () => void;
    const dataGate = new Promise<void>((resolve) => {
      continueData = resolve;
    });
    const findUserWithSubscription = vi
      .fn()
      .mockResolvedValueOnce(userWithSubscription({ profilePic: null }))
      .mockResolvedValueOnce(null);
    const deleteAccountData = vi.fn().mockImplementationOnce(async () => {
      markDataStarted();
      await dataGate;
    });
    const provider = mockProvider();
    const repository = mockRepository({
      withAccountDeletionLock,
      findUserWithSubscription,
      deleteAccountData,
    });
    const service = buildService(provider, repository);

    const first = service.deleteAccount("u1");
    await dataStarted;
    const second = service.deleteAccount("u1");
    continueData();

    await expect(Promise.all([first, second])).resolves.toEqual([
      { message: "Account deleted successfully" },
      { message: "Account deleted successfully" },
    ]);
    expect(deleteAccountData).toHaveBeenCalledOnce();
    expect(provider.deleteUser).toHaveBeenCalledOnce();
    expect(withAccountDeletionLock).toHaveBeenCalledTimes(2);
  });
});
