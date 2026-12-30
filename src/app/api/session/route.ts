import { z } from "zod";
import { getDb } from "@/server/db";
import { badRequest } from "@/server/errors";
import { noContent, route } from "@/server/http";
import { endSession, startSession } from "@/server/session";
import { findUser } from "@/server/users";

const Body = z.object({ userId: z.string() });

export const POST = route(async (request: Request) => {
  const { userId } = Body.parse(await request.json());
  const user = await findUser(await getDb(), userId);
  if (!user) throw badRequest("Choose one of the demo accounts.");
  await startSession(user.id);
  return Response.json({ user });
});

export const DELETE = route(async () => {
  await endSession();
  return noContent();
});
