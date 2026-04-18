/**
 * Tests for src/utils/security.ts — open-redirect prevention
 *
 * sanitizeInternalRedirect is the gate that stops a malicious `next` query
 * parameter from redirecting a freshly-authenticated user to an external site.
 * Every bypass vector must be explicitly rejected and every valid internal
 * path must pass through unmodified.
 */
import { describe, it, expect } from "vitest";

import {
  sanitizeInternalRedirect,
  DEFAULT_AUTH_REDIRECT,
} from "../src/utils/security";

// ─── Default export value ─────────────────────────────────────────────────────

describe("DEFAULT_AUTH_REDIRECT", () => {
  it("is the expected post-auth landing page", () => {
    expect(DEFAULT_AUTH_REDIRECT).toBe("/hushh-user-profile");
  });
});

// ─── sanitizeInternalRedirect — null / empty inputs ──────────────────────────

describe("sanitizeInternalRedirect — null and empty inputs", () => {
  it("returns the fallback for null", () => {
    expect(sanitizeInternalRedirect(null)).toBe(DEFAULT_AUTH_REDIRECT);
  });

  it("returns the fallback for undefined", () => {
    expect(sanitizeInternalRedirect(undefined)).toBe(DEFAULT_AUTH_REDIRECT);
  });

  it("returns the fallback for an empty string", () => {
    expect(sanitizeInternalRedirect("")).toBe(DEFAULT_AUTH_REDIRECT);
  });

  it("returns the fallback for a whitespace-only string", () => {
    expect(sanitizeInternalRedirect("   ")).toBe(DEFAULT_AUTH_REDIRECT);
  });
});

// ─── sanitizeInternalRedirect — open-redirect attack vectors ─────────────────

describe("sanitizeInternalRedirect — rejects external and malicious URLs", () => {
  it("rejects an absolute https URL", () => {
    expect(sanitizeInternalRedirect("https://evil.com/steal")).toBe(
      DEFAULT_AUTH_REDIRECT,
    );
  });

  it("rejects a protocol-relative URL (starts with //)", () => {
    // //evil.com is interpreted as https://evil.com by browsers
    expect(sanitizeInternalRedirect("//evil.com")).toBe(DEFAULT_AUTH_REDIRECT);
  });

  it("rejects a javascript: URI", () => {
    expect(sanitizeInternalRedirect("javascript:alert(1)")).toBe(
      DEFAULT_AUTH_REDIRECT,
    );
  });

  it("rejects a data: URI", () => {
    expect(sanitizeInternalRedirect("data:text/html,<script>")).toBe(
      DEFAULT_AUTH_REDIRECT,
    );
  });

  it("rejects a relative URL that does not start with /", () => {
    expect(sanitizeInternalRedirect("evil.com/path")).toBe(
      DEFAULT_AUTH_REDIRECT,
    );
  });

  it("rejects an http URL", () => {
    expect(sanitizeInternalRedirect("http://phishing.com")).toBe(
      DEFAULT_AUTH_REDIRECT,
    );
  });
});

// ─── sanitizeInternalRedirect — valid internal paths ─────────────────────────

describe("sanitizeInternalRedirect — accepts valid internal paths", () => {
  it("passes through a simple root path", () => {
    expect(sanitizeInternalRedirect("/")).toBe("/");
  });

  it("passes through a standard internal page path", () => {
    expect(sanitizeInternalRedirect("/hushh-user-profile")).toBe(
      "/hushh-user-profile",
    );
  });

  it("passes through a path with a query string", () => {
    expect(sanitizeInternalRedirect("/investor?view=public")).toBe(
      "/investor?view=public",
    );
  });

  it("passes through a path with a hash fragment", () => {
    expect(sanitizeInternalRedirect("/home#section")).toBe("/home#section");
  });

  it("passes through a path with both query string and hash", () => {
    expect(sanitizeInternalRedirect("/onboarding?step=3#form")).toBe(
      "/onboarding?step=3#form",
    );
  });

  it("trims leading and trailing whitespace before validation", () => {
    expect(sanitizeInternalRedirect("  /investor  ")).toBe("/investor");
  });
});

// ─── sanitizeInternalRedirect — custom fallback ───────────────────────────────

describe("sanitizeInternalRedirect — custom fallback parameter", () => {
  it("uses the provided custom fallback instead of the default", () => {
    expect(sanitizeInternalRedirect(null, "/login")).toBe("/login");
  });

  it("uses the custom fallback when an external URL is rejected", () => {
    expect(sanitizeInternalRedirect("https://attacker.io", "/home")).toBe(
      "/home",
    );
  });
});
