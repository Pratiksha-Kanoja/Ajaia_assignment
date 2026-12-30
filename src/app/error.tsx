"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="login">
      <h1>Something went wrong</h1>
      <p className="muted">The page couldn’t load. Your saved documents aren’t affected.</p>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
