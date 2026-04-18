/**
 * Tests for PII-masking utilities in src/utils/maskSensitiveData.ts
 *
 * These functions sit on the investor public-profile path. A masking failure
 * leaks real PII to unauthenticated viewers, so correctness and edge-case
 * coverage are treated as a security requirement here.
 */
import { describe, it, expect } from "vitest";

import {
  maskEmail,
  maskPhone,
  maskOnboardingField,
  maskProfileData,
} from "../src/utils/maskSensitiveData";

// ─── maskEmail ───────────────────────────────────────────────────────────────

describe("maskEmail", () => {
  it("masks a normal email: keeps first and last char, hides the middle", () => {
    expect(maskEmail("john@gmail.com")).toBe("j***n@gmail.com");
  });

  it("masks an email with a long username", () => {
    expect(maskEmail("investor@hushh.ai")).toBe("i***r@hushh.ai");
  });

  it("handles a 1-character username: shows the single char + ***", () => {
    expect(maskEmail("a@domain.com")).toBe("a***@domain.com");
  });

  it("handles a 2-character username: shows only the first char + ***", () => {
    expect(maskEmail("ab@domain.com")).toBe("a***@domain.com");
  });

  // Regression: username[0] on an empty string is `undefined`, which was
  // coercing to the literal string "undefined" in the template literal.
  it("handles an empty username (@domain.com) without leaking 'undefined'", () => {
    expect(maskEmail("@domain.com")).toBe("***@domain.com");
  });

  it("returns the fallback sentinel when there is no @ sign", () => {
    expect(maskEmail("notanemail")).toBe("***@***.com");
  });

  it("returns the fallback sentinel for an empty string", () => {
    expect(maskEmail("")).toBe("***@***.com");
  });

  it("returns the fallback sentinel for null input", () => {
    // Cast intentional — defensive against JS callers passing null at runtime
    expect(maskEmail(null as unknown as string)).toBe("***@***.com");
  });

  it("preserves the domain part of the email exactly", () => {
    const result = maskEmail("alice@example.co.uk");
    expect(result.endsWith("@example.co.uk")).toBe(true);
  });
});

// ─── maskPhone ───────────────────────────────────────────────────────────────

describe("maskPhone", () => {
  it("shows only the last 4 digits of a 10-digit number", () => {
    expect(maskPhone("9876543210", "+91")).toBe("+91-***-3210");
  });

  it("shows only the last 4 digits for a US number", () => {
    expect(maskPhone("4155551234", "+1")).toBe("+1-***-1234");
  });

  it("strips non-digit characters before masking", () => {
    // Input may come in with dashes or spaces from form submissions
    expect(maskPhone("987-654-3210", "+91")).toBe("+91-***-3210");
  });

  it("returns countryCode-*** when the number has fewer than 4 digits", () => {
    expect(maskPhone("123", "+44")).toBe("+44-***");
  });

  it("returns the fallback sentinel when phoneNumber is an empty string", () => {
    expect(maskPhone("", "+91")).toBe("+X-***-****");
  });
});

// ─── maskOnboardingField ─────────────────────────────────────────────────────

describe("maskOnboardingField", () => {
  it("masks legal_first_name: keeps first and last char", () => {
    expect(maskOnboardingField("legal_first_name", "Jonathan")).toBe("J***n");
  });

  it("masks legal_last_name: keeps first and last char", () => {
    expect(maskOnboardingField("legal_last_name", "Smith")).toBe("S***h");
  });

  it("masks a very short legal name with 2 chars or fewer as ***", () => {
    expect(maskOnboardingField("legal_first_name", "Al")).toBe("***");
  });

  it("masks date_of_birth entirely", () => {
    expect(maskOnboardingField("date_of_birth", "1990-04-15")).toBe("**/**/****");
  });

  it("masks ssn_encrypted as ***-**-****", () => {
    expect(maskOnboardingField("ssn_encrypted", "123-45-6789")).toBe("***-**-****");
  });

  it("masks address_line_1 as *****", () => {
    expect(maskOnboardingField("address_line_1", "123 Main St")).toBe("*****");
  });

  it("masks zip_code: shows only the last 2 digits", () => {
    expect(maskOnboardingField("zip_code", "94102")).toBe("***02");
  });

  it("returns *** for a zip_code shorter than 3 chars", () => {
    expect(maskOnboardingField("zip_code", "10")).toBe("***");
  });

  it("shows the investment amount range band for initial_investment_amount < 10K", () => {
    expect(maskOnboardingField("initial_investment_amount", 5000)).toBe("$1K - $10K");
  });

  it("shows the correct band for amounts between 10K and 50K", () => {
    expect(maskOnboardingField("initial_investment_amount", 25000)).toBe("$10K - $50K");
  });

  it("shows $1M+ for amounts at or above 1 million", () => {
    expect(maskOnboardingField("initial_investment_amount", 2000000)).toBe("$1M+");
  });

  it("returns non-sensitive fields (city) without masking", () => {
    expect(maskOnboardingField("city", "San Francisco")).toBe("San Francisco");
  });

  it("returns non-sensitive fields (residence_country) without masking", () => {
    expect(maskOnboardingField("residence_country", "US")).toBe("US");
  });
});

// ─── maskProfileData ─────────────────────────────────────────────────────────

describe("maskProfileData", () => {
  const RAW_PROFILE = {
    name: "Jane Investor",
    email: "jane@hushh.ai",
    age: 34,
    phone_number: "9876543210",
    phone_country_code: "+91",
    organisation: "Hushh Technologies",
    slug: "jane-investor",
  };

  it("returns the investor name unmasked", () => {
    const result = maskProfileData(RAW_PROFILE);
    expect(result.name).toBe("Jane Investor");
  });

  it("masks the email address", () => {
    const result = maskProfileData(RAW_PROFILE);
    expect(result.email).toBe("j***e@hushh.ai");
  });

  it("masks the phone number while retaining the country code", () => {
    const result = maskProfileData(RAW_PROFILE);
    expect(result.phone).toBe("+91-***-3210");
  });

  it("returns the slug unmasked (used for public profile URL)", () => {
    const result = maskProfileData(RAW_PROFILE);
    expect(result.slug).toBe("jane-investor");
  });

  it("passes the age value through unchanged", () => {
    const result = maskProfileData(RAW_PROFILE);
    expect(result.age).toBe(34);
  });

  it("passes the organisation field through unchanged", () => {
    const result = maskProfileData(RAW_PROFILE);
    expect(result.organisation).toBe("Hushh Technologies");
  });

  it("handles a null organisation gracefully", () => {
    const result = maskProfileData({ ...RAW_PROFILE, organisation: null });
    expect(result.organisation).toBeNull();
  });
});
