import { ZodError } from "zod";
import { AppError } from "./errors";

/** Wraps a route handler so every failure becomes `{ error: { code, message } }`. */
export function route<Args extends unknown[]>(handler: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof AppError) return failure(error.status, error.code, error.message);
      if (error instanceof ZodError) {
        return failure(400, "bad_request", error.issues[0]?.message ?? "Invalid request.");
      }
      if (error instanceof SyntaxError) {
        return failure(400, "bad_request", "The request body isn't valid JSON.");
      }
      console.error(error);
      return failure(500, "internal", "Something went wrong. Please try again.");
    }
  };
}

const failure = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status });

export const noContent = () => new Response(null, { status: 204 });
