export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const badRequest = (message: string) => new AppError(400, "bad_request", message);
export const unauthorized = () => new AppError(401, "unauthorized", "Please sign in.");
export const forbidden = (message: string) => new AppError(403, "forbidden", message);
export const notFound = () =>
  new AppError(404, "not_found", "This document doesn't exist or isn't shared with you.");
export const conflict = () =>
  new AppError(409, "conflict", "Someone else saved this document while you were editing.");
export const tooLarge = (message: string) => new AppError(413, "too_large", message);
