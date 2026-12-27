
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


export const getAllPosts: RequestHandler = async (_req, res, next) => {
  try {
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
