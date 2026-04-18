/**
 * Tests for src/utils/emailUtils.ts — Apple Private Relay detection
 *
 * Apple's "Hide My Email" gives users a relay address at
 * @privaterelay.appleid.com. The product uses these utilities to decide
 * whether NDA delivery, notifications, and profile display should fall back
 * to a stored real email or display a garbage-prefix warning.
 * Correctness here directly affects NDA workflow completion rates.
 */
import { describe, it, expect } from "vitest";

import {
  isPrivateRelayEmail,
  getEffectiveEmail,
  isGarbageEmailPrefix,
} from "../src/utils/emailUtils";

// ─── isPrivateRelayEmail ──────────────────────────────────────────────────────

describe("isPrivateRelayEmail", () => {
  it("returns true for a standard Apple Private Relay address", () => {
    expect(isPrivateRelayEmail("abc123xyz@privaterelay.appleid.com")).toBe(true);
  });

  it("is case-insensitive (Apple relay domain in mixed case)", () => {
    expect(isPrivateRelayEmail("abc123@PrivateRelay.AppleID.com")).toBe(true);
  });

  it("returns false for a real user email", () => {
    expect(isPrivateRelayEmail("jane@hushh.ai")).toBe(false);
  });

  it("returns false for a Gmail address", () => {
    expect(isPrivateRelayEmail("john.doe@gmail.com")).toBe(false);
  });

  it("returns false for null input", () => {
    expect(isPrivateRelayEmail(null)).toBe(false);
  });

  it("returns false for undefined input", () => {
    expect(isPrivateRelayEmail(undefined)).toBe(false);
  });

  it("returns false for an empty string", () => {
    expect(isPrivateRelayEmail("")).toBe(false);
  });
});

// ─── getEffectiveEmail ────────────────────────────────────────────────────────

describe("getEffectiveEmail", () => {
  it("returns real_email from user_metadata when it is not a relay address", () => {
    const user = {
      email: "relay123@privaterelay.appleid.com",
      user_metadata: { real_email: "jane@hushh.ai" },
    };
    expect(getEffectiveEmail(user)).toBe("jane@hushh.ai");
  });

  it("falls back to user.email when real_email in metadata is itself a relay address", () => {
    // Edge case: real_email field was accidentally populated with another relay
    const user = {
      email: "fallback@example.com",
      user_metadata: { real_email: "hidden@privaterelay.appleid.com" },
    };
    expect(getEffectiveEmail(user)).toBe("fallback@example.com");
  });

  it("returns user.email when user_metadata is absent", () => {
    const user = { email: "investor@hushh.ai" };
    expect(getEffectiveEmail(user)).toBe("investor@hushh.ai");
  });

  it("returns user.email when user_metadata has no real_email key", () => {
    const user = {
      email: "investor@hushh.ai",
      user_metadata: { avatar_url: "https://example.com/avatar.png" },
    };
    expect(getEffectiveEmail(user)).toBe("investor@hushh.ai");
  });

  it("returns empty string when both email sources are absent", () => {
    const user = { email: undefined, user_metadata: {} };
    expect(getEffectiveEmail(user)).toBe("");
  });
});

// ─── isGarbageEmailPrefix ─────────────────────────────────────────────────────

describe("isGarbageEmailPrefix", () => {
  it("returns true for an Apple Private Relay address (relay domain is garbage)", () => {
    expect(isGarbageEmailPrefix("abc123@privaterelay.appleid.com")).toBe(true);
  });

  it("returns true for a random-looking alphanumeric prefix with no separators", () => {
    // Apple relay prefixes are random hex-like strings: no dots, dashes, underscores
    expect(isGarbageEmailPrefix("dxkf83jd@gmail.com")).toBe(true);
  });

  it("returns false for an email with a dot in the prefix (real name pattern)", () => {
    expect(isGarbageEmailPrefix("john.doe@example.com")).toBe(false);
  });

  it("returns false for an email with an underscore in the prefix", () => {
    expect(isGarbageEmailPrefix("jane_smith@hushh.ai")).toBe(false);
  });

  it("returns false for a short prefix (fewer than 6 chars, likely a real alias)", () => {
    expect(isGarbageEmailPrefix("kai@hushh.ai")).toBe(false);
  });

  it("returns false for null input", () => {
    expect(isGarbageEmailPrefix(null)).toBe(false);
  });

  it("returns false for undefined input", () => {
    expect(isGarbageEmailPrefix(undefined)).toBe(false);
  });
});
