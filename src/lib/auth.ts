// src/lib/auth.ts
import { TANKS_BASE_URL } from "@/helper/base_url";

const KEYS = {
  ACCESS_TOKEN:  "sc_access_token",
  REFRESH_TOKEN: "sc_refresh_token",
  EXPIRES_AT:    "sc_expires_at",
};

// ── Storage helpers ────────────────────────────────────────────────────────────
export const authStorage = {
  setSession: (accessToken: string, refreshToken: string, expiresIn: number) => {
    const expiresAt = Date.now() + expiresIn * 1000;
    localStorage.setItem(KEYS.ACCESS_TOKEN,  accessToken);
    localStorage.setItem(KEYS.REFRESH_TOKEN, refreshToken);
    localStorage.setItem(KEYS.EXPIRES_AT,    String(expiresAt));
  },

  getToken:        (): string | null => localStorage.getItem(KEYS.ACCESS_TOKEN),
  getRefreshToken: (): string | null => localStorage.getItem(KEYS.REFRESH_TOKEN),
  getExpiresAt:    (): number        => Number(localStorage.getItem(KEYS.EXPIRES_AT) || 0),

  clearSession: () => {
    localStorage.removeItem(KEYS.ACCESS_TOKEN);
    localStorage.removeItem(KEYS.REFRESH_TOKEN);
    localStorage.removeItem(KEYS.EXPIRES_AT);
  },

  isLoggedIn: (): boolean => !!localStorage.getItem(KEYS.ACCESS_TOKEN),

  // True if token is already expired
  isExpired: (): boolean => {
    const expiresAt = Number(localStorage.getItem(KEYS.EXPIRES_AT) || 0);
    return expiresAt > 0 && Date.now() > expiresAt;
  },

  // True if token expires within the next 5 minutes
  isExpiringSoon: (): boolean => {
    const expiresAt = Number(localStorage.getItem(KEYS.EXPIRES_AT) || 0);
    return expiresAt > 0 && (expiresAt - Date.now()) < 5 * 60 * 1000;
  },
};

// ── Token refresh ──────────────────────────────────────────────────────────────
let _refreshPromise: Promise<boolean> | null = null;

export const refreshAccessToken = async (): Promise<boolean> => {
  if (_refreshPromise) return _refreshPromise;

  _refreshPromise = (async () => {
    const refreshToken = authStorage.getRefreshToken();
    if (!refreshToken) return false;

    try {
      const res = await fetch(`${TANKS_BASE_URL}/users/refresh`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ refresh_token: refreshToken }),
      });

      if (!res.ok) {
        authStorage.clearSession();
        window.location.href = "/auth";
        return false;
      }

      const data = await res.json();
      authStorage.setSession(data.access_token, data.refresh_token, data.expires_in);
      return true;

    } catch {
      return false;
    } finally {
      _refreshPromise = null;
    }
  })();

  return _refreshPromise;
};

// ── Authenticated fetch ────────────────────────────────────────────────────────
export const apiFetch = async (url: string, options: RequestInit = {}): Promise<Response> => {
  if (authStorage.isExpiringSoon()) {
    await refreshAccessToken();
  }

  const token = authStorage.getToken();

  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "Accept":       "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (response.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      const newToken = authStorage.getToken();
      return fetch(url, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          "Accept":       "application/json",
          ...(newToken ? { Authorization: `Bearer ${newToken}` } : {}),
          ...options.headers,
        },
      });
    }
    window.location.href = "/auth";
  }

  return response;
};

// ── Authenticated WebSocket URL ────────────────────────────────────────────────
export const authWsUrl = (url: string): string => {
  const token = authStorage.getToken();
  return token ? `${url}?token=${token}` : url;
};

// ── Background token refresh timer ────────────────────────────────────────────
let _refreshTimer: ReturnType<typeof setInterval> | null = null;
let _visibilityHandler: (() => void) | null = null;

export const startTokenRefreshTimer = async () => {
  if (_refreshTimer) return;

  // ── FIX: On startup, immediately handle expired or expiring token ──────────
  // This covers the case where the user closed the tab and reopened hours later.
  if (authStorage.isLoggedIn()) {
    if (authStorage.isExpired()) {
      // Token already expired — try refresh immediately before anything loads
      console.log("[Auth] Token expired on startup — refreshing...");
      const ok = await refreshAccessToken();
      if (!ok) return; // redirected to /auth inside refreshAccessToken
    } else if (authStorage.isExpiringSoon()) {
      console.log("[Auth] Token expiring soon on startup — refreshing...");
      await refreshAccessToken();
    }
  }

  // ── FIX: Handle returning to tab after hours away ─────────────────────────
  _visibilityHandler = async () => {
    if (document.visibilityState !== 'visible') return;
    if (!authStorage.isLoggedIn()) return;

    if (authStorage.isExpired()) {
      console.log("[Auth] Token expired on tab focus — refreshing...");
      await refreshAccessToken();
    } else if (authStorage.isExpiringSoon()) {
      console.log("[Auth] Token expiring soon on tab focus — refreshing...");
      await refreshAccessToken();
    }
  };
  document.addEventListener('visibilitychange', _visibilityHandler);

  // ── Periodic check every 60 seconds while tab is open ────────────────────
  _refreshTimer = setInterval(async () => {
    if (!authStorage.isLoggedIn()) return;
    if (authStorage.isExpiringSoon()) {
      console.log("[Auth] Token expiring soon — refreshing...");
      await refreshAccessToken();
    }
  }, 60 * 1000);
};

export const stopTokenRefreshTimer = () => {
  if (_refreshTimer) {
    clearInterval(_refreshTimer);
    _refreshTimer = null;
  }
  if (_visibilityHandler) {
    document.removeEventListener('visibilitychange', _visibilityHandler);
    _visibilityHandler = null;
  }
};

// ── Logout helper ──────────────────────────────────────────────────────────────
export const logout = async () => {
  stopTokenRefreshTimer();
  try {
    await apiFetch(`${TANKS_BASE_URL}/users/logout`, { method: "POST" });
  } catch {
    // ignore
  }
  authStorage.clearSession();
  window.location.href = "/auth";
};