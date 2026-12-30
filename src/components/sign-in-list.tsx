"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { User } from "@/lib/types";
import { Avatar } from "./avatar";

export function SignInList({ users }: { users: User[] }) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function signIn(userId: string) {
    setPendingId(userId);
    setError("");
    try {
      await api("/api/session", "POST", { userId });
      router.push("/");
      router.refresh();
    } catch (cause) {
      setError(errorMessage(cause));
      setPendingId(null);
    }
  }

  return (
    <>
      <ul className="account-list">
        {users.map((user) => (
          <li key={user.id}>
            <button onClick={() => signIn(user.id)} disabled={pendingId !== null}>
              <Avatar user={user} />
              <span>
                <strong>{user.name}</strong>
                <span className="muted">{user.email}</span>
              </span>
              <span className="muted">{pendingId === user.id ? "Signing in…" : "Sign in"}</span>
            </button>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="error-text">{error}</p>}
    </>
  );
}
