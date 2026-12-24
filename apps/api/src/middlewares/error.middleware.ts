import type { ErrorRequestHandler } from "express";
import { HttpError } from "../errors/http-error.js";

export const errorMiddleware: ErrorRequestHandler = (
  error,
  _req,
  res,
  next,
) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const parserError = error as { type?: unknown };

  if (parserError?.type === "entity.parse.failed") {
    res.status(400).json({
      success: false,
      message: "Request body contains invalid JSON.",
    });
    return;
  }

  if (parserError?.type === "entity.too.large") {
    res.status(413).json({
      success: false,
      message: "Request body is too large.",
    });
    return;
  }

  if (error instanceof HttpError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  console.error(error);
  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};
