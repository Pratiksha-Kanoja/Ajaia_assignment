import type { User } from "@/lib/types";

export function Avatar({ user }: { user: User }) {
  const initials = user.name.split(" ").map((part) => part[0]).join("").slice(0, 2);
  return (
    <span className="avatar" data-user={user.id} aria-hidden="true">
      {initials}
    </span>
  );
}
