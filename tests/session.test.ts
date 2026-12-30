import { expect, it } from "vitest";
import { createToken, readToken } from "@/server/session";

it("accepts its own tokens and rejects edited or expired ones", () => {
  const token = createToken("alice");
  expect(readToken(token)).toBe("alice");
  expect(readToken(token.replace("alice", "bob"))).toBeNull();
  expect(readToken("alice")).toBeNull();
  expect(readToken(token, Date.now() + 8 * 24 * 60 * 60 * 1000)).toBeNull();
});
