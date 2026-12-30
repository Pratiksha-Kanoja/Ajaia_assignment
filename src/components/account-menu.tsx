"use client";

import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { Avatar } from "./avatar";

type Props = {
  user: User;
  /** Return false to stay signed in, for example to keep unsaved work. */
  beforeSignOut?: () => Promise<boolean>;
};

export function AccountMenu({ user, beforeSignOut }: Props) {
  const router = useRouter();

  async function signOut() {
    if (beforeSignOut && !(await beforeSignOut())) return;
    await api("/api/session", "DELETE").catch(() => {});
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="account">
      <Avatar user={user} />
      <span className="account-name">{user.name}</span>
      <button className="link-button" onClick={signOut}>
        Switch account
      </button>
    </div>
  );
}
