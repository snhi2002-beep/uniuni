
import type { RequestHandler } from "express";
import * as postService from "./post.service";


export const createPost: RequestHandler = async (req, res, next) => {
  if(!req.file) throw new Error("File not found")
  try {
    const post = await postService.createPost(req.body, req.session.user.id, req.file);
    res.status(201).json({
      success: true,
      message: "Post created successfully",
      data: post,
    });
  } catch (error) {
    next(error);
  }
};


export const getAllPosts: RequestHandler = async (req, res, next) => {
  try {
    const hasPagination =
      req.query.page !== undefined || req.query.limit !== undefined;

    if (hasPagination) {
      const rawPage = req.query.page;
      const rawLimit = req.query.limit;
      const page =
        rawPage === undefined
          ? 1
          : typeof rawPage === "string"
            ? Number(rawPage)
            : Number.NaN;
      const limit =
        rawLimit === undefined
          ? 10
          : typeof rawLimit === "string"
            ? Number(rawLimit)
            : Number.NaN;

      if (
        !Number.isSafeInteger(page) ||
        page < 1 ||
        !Number.isSafeInteger(limit) ||
        limit < 1
      ) {
        res.status(400).json({
          success: false,
          message: "Page and limit must be positive integers.",
          data: null,
        });
        return;
      }

      const result = await postService.getPaginatedPosts(page, limit);

      res.status(200).json({
        success: true,
        message: "Posts retrieved successfully",
        data: result.posts,
        pagination: result.pagination,
      });
      return;
    }

    // Keep the original unpaginated response for existing API consumers.
    const posts = await postService.getAllPosts();

    res.status(200).json({
      success: true,
      message: "Posts retrieved successfully",
      data: posts,
    });
  } catch (error) {
    next(error);
  }
};


export const getPostById: RequestHandler = async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const post = await postService.getPostById(id);

    res.status(200).json({
      success: true,
      message: "Post retrieved successfully",
      data: post,
    });
  } catch (error) {
    next(error);
  }
};


export const deletePost: RequestHandler = async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const post = await postService.removePost(id, req.session.user.id);

    res.status(200).json({
      success: true,
      message: "Post deleted successfully",
      data: post,
    });
  } catch (error) {
    next(error);
  }
};
