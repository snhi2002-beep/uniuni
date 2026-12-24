import { describe, expect, it } from "@jest/globals";
import { validateCreatePostPayload } from "../post.validation";

describe("validateCreatePostPayload", () => {
  it("rejects null, arrays, and non-object request bodies", () => {
    expect(validateCreatePostPayload(null)).toMatchObject({
      valid: false,
      message: "Request body must be a JSON object",
    });
    expect(validateCreatePostPayload([])).toMatchObject({ valid: false });
    expect(validateCreatePostPayload("post")).toMatchObject({ valid: false });
  });

  it("requires non-empty content", () => {
    expect(
      validateCreatePostPayload({ content: "   ", postType: "FOUND" }),
    ).toMatchObject({
      valid: false,
      message: "Post content is required",
    });
  });

  it("rejects content longer than 5,000 characters", () => {
    expect(
      validateCreatePostPayload({
        content: "x".repeat(5001),
        postType: "LOST",
      }),
    ).toMatchObject({ valid: false });
  });

  it("accepts exactly 5,000 characters", () => {
    const result = validateCreatePostPayload({
      content: "x".repeat(5000),
      postType: "LOST",
    });

    expect(result).toMatchObject({ valid: true });
    if (result.valid) expect(result.data.content).toHaveLength(5000);
  });

  it("only accepts FOUND and LOST post types", () => {
    expect(
      validateCreatePostPayload({ content: "A phone", postType: "OTHER" }),
    ).toMatchObject({ valid: false });
  });

  it("trims valid content and returns the normalized payload", () => {
    expect(
      validateCreatePostPayload({
        content: "  Found a wallet  ",
        postType: "FOUND",
      }),
    ).toEqual({
      valid: true,
      data: {
        content: "Found a wallet",
        postType: "FOUND",
      },
    });
  });
});
