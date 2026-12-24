import { describe, expect, it } from "@jest/globals";
import {
  validateMessageText,
  validateUserId,
} from "../message.validation";

describe("message request validation", () => {
  describe("validateUserId", () => {
    it("accepts a non-empty string identifier", () => {
      expect(validateUserId("member-123")).toBe(true);
    });

    it("rejects empty, whitespace-only, non-string and oversized identifiers", () => {
      expect(validateUserId("")).toBe(false);
      expect(validateUserId("   ")).toBe(false);
      expect(validateUserId(123)).toBe(false);
      expect(validateUserId("x".repeat(257))).toBe(false);
    });

    it("accepts an identifier at the maximum length", () => {
      expect(validateUserId("x".repeat(256))).toBe(true);
    });
  });

  describe("validateMessageText", () => {
    it("accepts non-empty text up to 5,000 characters", () => {
      expect(validateMessageText("Hello")).toBe(true);
      expect(validateMessageText("x".repeat(5000))).toBe(true);
    });

    it("rejects empty, whitespace-only, non-string and oversized content", () => {
      expect(validateMessageText("")).toBe(false);
      expect(validateMessageText("   ")).toBe(false);
      expect(validateMessageText(null)).toBe(false);
      expect(validateMessageText("x".repeat(5001))).toBe(false);
    });
  });
});
