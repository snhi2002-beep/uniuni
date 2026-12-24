import {
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import * as postRepository from "../post.repository";
import {
  createPost,
  getPostById,
  removePost,
} from "../post.service";

jest.mock("../post.repository.js", () => ({
  createPost: jest.fn(),
  findPostById: jest.fn(),
  deletePost: jest.fn(),
}));

const createPostMock = jest.mocked(postRepository.createPost);
const findPostByIdMock = jest.mocked(postRepository.findPostById);
const deletePostMock = jest.mocked(postRepository.deletePost);

describe("post service", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe("createPost", () => {
    it("rejects null, arrays, and other non-object bodies with 400", async () => {
      await expect(createPost(null, "user-1")).rejects.toMatchObject({
        statusCode: 400,
      });
      await expect(createPost([], "user-1")).rejects.toMatchObject({
        statusCode: 400,
      });
      await expect(createPost("invalid", "user-1")).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    it("requires content and a valid FOUND or LOST type", async () => {
      await expect(
        createPost({ content: "   ", postType: "FOUND" }, "user-1"),
      ).rejects.toMatchObject({ statusCode: 400 });

      await expect(
        createPost({ content: "A wallet", postType: "OTHER" }, "user-1"),
      ).rejects.toMatchObject({ statusCode: 400 });

      await expect(
        createPost({ content: "x".repeat(5001), postType: "LOST" }, "user-1"),
      ).rejects.toMatchObject({ statusCode: 400 });

      expect(createPostMock).not.toHaveBeenCalled();
    });

    it("trims valid content before saving", async () => {
      createPostMock.mockResolvedValue({
        id: 12,
        userId: "user-1",
        content: "Found a wallet",
        postType: "FOUND",
      } as Awaited<ReturnType<typeof postRepository.createPost>>);

      await createPost(
        { content: "  Found a wallet  ", postType: "FOUND" },
        "user-1",
      );

      expect(createPostMock).toHaveBeenCalledWith({
        content: "Found a wallet",
        postType: "FOUND",
        userId: "user-1",
      });
    });

    it("requires an authenticated user ID", async () => {
      await expect(
        createPost({ content: "Found a wallet", postType: "FOUND" }, "  "),
      ).rejects.toMatchObject({ statusCode: 401 });
      expect(createPostMock).not.toHaveBeenCalled();
    });
  });

  describe("getPostById", () => {
    it("rejects invalid identifiers and reports missing posts", async () => {
      await expect(getPostById(0)).rejects.toMatchObject({ statusCode: 400 });
      await expect(getPostById(1.5)).rejects.toMatchObject({ statusCode: 400 });

      findPostByIdMock.mockResolvedValue(null);
      await expect(getPostById(404)).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });

  describe("removePost", () => {
    it("prevents one user from deleting another user's post", async () => {
      findPostByIdMock.mockResolvedValue({
        id: 7,
        userId: "owner-1",
      } as Awaited<ReturnType<typeof postRepository.findPostById>>);

      await expect(removePost(7, "intruder-1")).rejects.toMatchObject({
        statusCode: 403,
      });
      expect(deletePostMock).not.toHaveBeenCalled();
    });

    it("deletes a post owned by the authenticated user", async () => {
      const existingPost = {
        id: 7,
        userId: "owner-1",
        content: "Found a phone",
        postType: "FOUND",
      } as Awaited<ReturnType<typeof postRepository.findPostById>>;

      findPostByIdMock.mockResolvedValue(existingPost);
      deletePostMock.mockResolvedValue(existingPost as NonNullable<typeof existingPost>);

      await removePost(7, "owner-1");

      expect(deletePostMock).toHaveBeenCalledWith(7);
    });
  });
});
