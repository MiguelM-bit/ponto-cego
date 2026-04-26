import {
  clearClientAuthState,
  validateSessionAndProfile,
  forceClientSignOut,
  requireValidatedSessionUser,
} from "@/lib/auth-guard";

// Mock the supabase module
jest.mock("../../lib/supabase", () => ({
  getSupabaseClient: jest.fn(),
}));

import { getSupabaseClient } from "@/lib/supabase";

const mockGetSupabaseClient = getSupabaseClient as jest.MockedFunction<
  typeof getSupabaseClient
>;

function createMockSupabase(overrides: Record<string, unknown> = {}) {
  return {
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: null }, error: null }),
      refreshSession: jest.fn().mockResolvedValue({ data: { session: null }, error: null }),
      signOut: jest.fn().mockResolvedValue({ error: null }),
      ...overrides,
    },
    from: jest.fn().mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
    }),
  };
}

function createMockSession(expiresAt?: number) {
  return {
    user: { id: "user-123", email: "test@example.com" },
    expires_at: expiresAt ?? Math.floor(Date.now() / 1000) + 3600,
    access_token: "mock-access-token",
    refresh_token: "mock-refresh-token",
  };
}

describe("clearClientAuthState", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("clears Supabase auth tokens from localStorage", () => {
    localStorage.setItem("sb-abc123-auth-token", "token-value");
    localStorage.setItem("other-key", "other-value");

    clearClientAuthState();

    expect(localStorage.getItem("sb-abc123-auth-token")).toBeNull();
    expect(localStorage.getItem("other-key")).toBe("other-value");
  });

  it("clears pontocego-prefixed keys from localStorage", () => {
    localStorage.setItem("pontocego:some-key", "some-value");
    localStorage.setItem("unrelated-key", "unrelated-value");

    clearClientAuthState();

    expect(localStorage.getItem("pontocego:some-key")).toBeNull();
    expect(localStorage.getItem("unrelated-key")).toBe("unrelated-value");
  });

  it("clears matching keys from sessionStorage", () => {
    sessionStorage.setItem("sb-xyz-auth-token", "token-value");
    sessionStorage.setItem("pontocego:flag", "1");
    sessionStorage.setItem("keep-me", "yes");

    clearClientAuthState();

    expect(sessionStorage.getItem("sb-xyz-auth-token")).toBeNull();
    expect(sessionStorage.getItem("pontocego:flag")).toBeNull();
    expect(sessionStorage.getItem("keep-me")).toBe("yes");
  });

  it("does nothing when window is undefined (SSR)", () => {
    const originalWindow = global.window;
    // @ts-expect-error - simulating SSR
    delete global.window;
    // Should not throw
    expect(() => clearClientAuthState()).not.toThrow();
    global.window = originalWindow;
  });
});

describe("validateSessionAndProfile", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns valid: false with reason "no-session" when there is no session', async () => {
    const mockSupabase = createMockSupabase({
      getSession: jest.fn().mockResolvedValue({ data: { session: null }, error: null }),
    });
    mockGetSupabaseClient.mockReturnValue(mockSupabase as ReturnType<typeof getSupabaseClient>);

    const result = await validateSessionAndProfile();

    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.reason).toBe("no-session");
    }
  });

  it('returns valid: false with reason "session-error" when getSession returns an error', async () => {
    const mockSupabase = createMockSupabase({
      getSession: jest.fn().mockResolvedValue({
        data: { session: null },
        error: { message: "session error" },
      }),
    });
    mockGetSupabaseClient.mockReturnValue(mockSupabase as ReturnType<typeof getSupabaseClient>);

    const result = await validateSessionAndProfile();

    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.reason).toBe("session-error");
    }
  });

  it('returns valid: false with reason "profile-missing" when profile does not exist', async () => {
    const session = createMockSession();
    const mockSupabase = {
      auth: {
        getSession: jest.fn().mockResolvedValue({ data: { session }, error: null }),
        refreshSession: jest.fn(),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
      }),
    };
    mockGetSupabaseClient.mockReturnValue(mockSupabase as ReturnType<typeof getSupabaseClient>);

    const result = await validateSessionAndProfile();

    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.reason).toBe("profile-missing");
    }
  });

  it("returns valid: true with session and user when session and profile are valid", async () => {
    const session = createMockSession();
    const mockSupabase = {
      auth: {
        getSession: jest.fn().mockResolvedValue({ data: { session }, error: null }),
        refreshSession: jest.fn(),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockResolvedValue({ data: { id: "user-123" }, error: null }),
      }),
    };
    mockGetSupabaseClient.mockReturnValue(mockSupabase as ReturnType<typeof getSupabaseClient>);

    const result = await validateSessionAndProfile();

    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.session).toBe(session);
      expect(result.user).toBe(session.user);
    }
  });

  it('returns valid: false with reason "profile-check-failed" when profile query errors', async () => {
    const session = createMockSession();
    const mockSupabase = {
      auth: {
        getSession: jest.fn().mockResolvedValue({ data: { session }, error: null }),
        refreshSession: jest.fn(),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest
          .fn()
          .mockResolvedValue({ data: null, error: { message: "db error" } }),
      }),
    };
    mockGetSupabaseClient.mockReturnValue(mockSupabase as ReturnType<typeof getSupabaseClient>);

    const result = await validateSessionAndProfile();

    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.reason).toBe("profile-check-failed");
    }
  });

  it('refreshes session when it is near expiration and returns valid when profile exists', async () => {
    const nowInSeconds = Math.floor(Date.now() / 1000);
    const nearlyExpiredSession = createMockSession(nowInSeconds + 10); // expires in 10s (< 30s)
    const refreshedSession = createMockSession(nowInSeconds + 3600);

    const mockSupabase = {
      auth: {
        getSession: jest.fn().mockResolvedValue({
          data: { session: nearlyExpiredSession },
          error: null,
        }),
        refreshSession: jest.fn().mockResolvedValue({
          data: { session: refreshedSession },
          error: null,
        }),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockResolvedValue({ data: { id: "user-123" }, error: null }),
      }),
    };
    mockGetSupabaseClient.mockReturnValue(mockSupabase as ReturnType<typeof getSupabaseClient>);

    const result = await validateSessionAndProfile();

    expect(mockSupabase.auth.refreshSession).toHaveBeenCalled();
    expect(result.valid).toBe(true);
  });

  it('returns valid: false with "refresh-failed" when session refresh fails', async () => {
    const nowInSeconds = Math.floor(Date.now() / 1000);
    const nearlyExpiredSession = createMockSession(nowInSeconds + 10);

    const mockSupabase = {
      auth: {
        getSession: jest.fn().mockResolvedValue({
          data: { session: nearlyExpiredSession },
          error: null,
        }),
        refreshSession: jest.fn().mockResolvedValue({
          data: { session: null },
          error: { message: "refresh failed" },
        }),
      },
      from: jest.fn(),
    };
    mockGetSupabaseClient.mockReturnValue(mockSupabase as ReturnType<typeof getSupabaseClient>);

    const result = await validateSessionAndProfile();

    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.reason).toBe("refresh-failed");
    }
  });
});

describe("forceClientSignOut", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  it("calls supabase signOut with local scope", async () => {
    const mockSignOut = jest.fn().mockResolvedValue({ error: null });
    const mockSupabase = createMockSupabase({ signOut: mockSignOut });
    mockGetSupabaseClient.mockReturnValue(mockSupabase as ReturnType<typeof getSupabaseClient>);

    await forceClientSignOut();

    expect(mockSignOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("clears client auth state even if signOut throws", async () => {
    const mockSignOut = jest.fn().mockRejectedValue(new Error("network error"));
    const mockSupabase = createMockSupabase({ signOut: mockSignOut });
    mockGetSupabaseClient.mockReturnValue(mockSupabase as ReturnType<typeof getSupabaseClient>);

    localStorage.setItem("sb-test-auth-token", "some-token");

    try {
      await forceClientSignOut();
    } catch {
      // expected - signOut threw, but clearClientAuthState should still run
    }

    expect(localStorage.getItem("sb-test-auth-token")).toBeNull();
  });

  it("does not redirect when redirectToLogin is false", async () => {
    const mockSignOut = jest.fn().mockResolvedValue({ error: null });
    const mockSupabase = createMockSupabase({ signOut: mockSignOut });
    mockGetSupabaseClient.mockReturnValue(mockSupabase as ReturnType<typeof getSupabaseClient>);

    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    const originalLocation = window.location;
    delete (window as { location?: unknown }).location;
    const mockReplace = jest.fn();
    (window as { location: unknown }).location = {
      replace: mockReplace,
      pathname: "/",
    };

    await forceClientSignOut({ redirectToLogin: false });

    expect(mockReplace).not.toHaveBeenCalled();

    (window as { location: unknown }).location = originalLocation;
    consoleErrorSpy.mockRestore();
  });
});

describe("requireValidatedSessionUser", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns the validation result when session is valid and no expectedUserId", async () => {
    const session = createMockSession();
    const mockSupabase = {
      auth: {
        getSession: jest.fn().mockResolvedValue({ data: { session }, error: null }),
        refreshSession: jest.fn(),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockResolvedValue({ data: { id: "user-123" }, error: null }),
      }),
    };
    mockGetSupabaseClient.mockReturnValue(mockSupabase as ReturnType<typeof getSupabaseClient>);

    const result = await requireValidatedSessionUser();

    expect(result.valid).toBe(true);
  });

  it("throws an error when session is not valid", async () => {
    const mockSupabase = createMockSupabase({
      getSession: jest.fn().mockResolvedValue({ data: { session: null }, error: null }),
    });
    mockGetSupabaseClient.mockReturnValue(mockSupabase as ReturnType<typeof getSupabaseClient>);

    await expect(requireValidatedSessionUser()).rejects.toThrow("No active session.");
  });

  it("throws an error when user ID does not match expectedUserId", async () => {
    const session = createMockSession();
    const mockSignOut = jest.fn().mockResolvedValue({ error: null });
    const mockSupabase = {
      auth: {
        getSession: jest.fn().mockResolvedValue({ data: { session }, error: null }),
        refreshSession: jest.fn(),
        signOut: mockSignOut,
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockResolvedValue({ data: { id: "user-123" }, error: null }),
      }),
    };
    mockGetSupabaseClient.mockReturnValue(mockSupabase as ReturnType<typeof getSupabaseClient>);

    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    const originalLocation = window.location;
    delete (window as { location?: unknown }).location;
    (window as { location: unknown }).location = {
      replace: jest.fn(),
      pathname: "/",
    };

    await expect(requireValidatedSessionUser("different-user-id")).rejects.toThrow(
      "Session user mismatch."
    );

    (window as { location: unknown }).location = originalLocation;
    consoleErrorSpy.mockRestore();
  });

  it("does not throw when expectedUserId matches the session user", async () => {
    const session = createMockSession();
    const mockSupabase = {
      auth: {
        getSession: jest.fn().mockResolvedValue({ data: { session }, error: null }),
        refreshSession: jest.fn(),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockResolvedValue({ data: { id: "user-123" }, error: null }),
      }),
    };
    mockGetSupabaseClient.mockReturnValue(mockSupabase as ReturnType<typeof getSupabaseClient>);

    await expect(requireValidatedSessionUser("user-123")).resolves.toBeTruthy();
  });
});
