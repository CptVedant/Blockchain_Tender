import { useState } from "react";
import { useFirebaseAuth } from "@/hooks/useFirebaseAuth";

export function UserAuth() {
  const { user, isLoading, error, signIn, signUp, signOutUser } = useFirebaseAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Checking your account…</p>;
  }

  if (user) {
    return (
      <div className="rounded-2xl border border-hairline bg-card p-8 shadow-panel">
        <p className="label-caps mb-3 text-gov-accent">User Account</p>
        <h2 className="mb-2 text-2xl font-bold">You are signed in</h2>
        <p className="mb-6 text-sm text-muted-foreground">{user.email}</p>
        <button
          type="button"
          onClick={signOutUser}
          className="rounded-lg border border-hairline px-5 py-3 text-sm font-semibold hover:bg-surface-strong"
        >
          Sign out
        </button>
      </div>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      if (mode === "signin") {
        await signIn(email, password);
      } else {
        await signUp(name, email, password);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-hairline bg-card p-8 shadow-panel"
    >
      <p className="label-caps mb-3 text-gov-accent">Firebase Account</p>
      <h2 className="mb-2 text-2xl font-bold">
        {mode === "signin" ? "Sign in" : "Create an account"}
      </h2>
      <p className="mb-6 text-sm text-muted-foreground">
        Use your account to save your procurement activity and access vendor features.
      </p>
      <div className="space-y-4">
        {mode === "signup" && (
          <input
            type="text"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Full name or company name"
            className="w-full rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none focus:border-gov-accent"
          />
        )}
        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email address"
          className="w-full rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none focus:border-gov-accent"
        />
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Password (at least 6 characters)"
          className="w-full rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none focus:border-gov-accent"
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-gov-accent px-6 py-3 text-sm font-semibold text-gov-accent-foreground disabled:opacity-50"
        >
          {isSubmitting ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
        </button>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
      <button
        type="button"
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        className="mt-5 text-sm font-semibold text-gov-accent hover:underline"
      >
        {mode === "signin" ? "Create a new account" : "I already have an account"}
      </button>
    </form>
  );
}
