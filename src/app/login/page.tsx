import type { Metadata } from "next";
import { SignInList } from "@/components/sign-in-list";
import { getDb } from "@/server/db";
import { listUsers } from "@/server/users";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const users = await listUsers(await getDb());
  return (
    <main className="login">
      <h1>Ajaia Docs</h1>
      <p className="muted">
        Choose a demo account. There’s no password. To see sharing from both sides, open a second
        account in a private window.
      </p>
      <SignInList users={users} />
    </main>
  );
}
