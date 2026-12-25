import { localDemo } from "@/blockchain/wallet";
import { useState } from "react";
import { useFirebaseAuth } from "@/hooks/useFirebaseAuth";

export function AdminAccess({ children }: { children: React.ReactNode }) {
  const { user, isLoading, error, signIn, signOutUser } = useFirebaseAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const adminEmail = (
    import.meta.env["VITE_ADMIN_EMAIL"] ?? "admin@opentender.local"
  ).toLowerCase();

  if (localDemo || !import.meta.env["VITE_FIREBASE_API_KEY"]) return <>{children}</>;
  if (isLoading) {
    return (
      <p className="rounded-xl border border-hairline bg-card p-6 text-sm text-muted-foreground">
        Checking administrator session…
      </p>
    );
  }

  if (!user) {
    async function handleSignIn(event: React.FormEvent<HTMLFormElement>) {
      event.preventDefault();
      setIsSigningIn(true);
      try {
        await signIn(email, password);
      } finally {
        setIsSigningIn(false);
      }
    }

    return (
      <form
        onSubmit={handleSignIn}
        className="max-w-md rounded-2xl border border-hairline bg-card p-8 shadow-panel"
      >
        <p className="label-caps mb-3 text-gov-accent">Firebase Authentication</p>
        <h3 className="mb-2 text-2xl font-bold">Administrator sign in</h3>
        <p className="mb-6 text-sm text-muted-foreground">
          Sign in with the Firebase account authorized to create tenders.
        </p>
        <div className="mb-6 rounded-lg bg-surface-strong p-4 text-xs leading-relaxed text-muted-foreground">
          In Firebase Console, enable <strong>Email/Password</strong> under Authentication → Sign-in
          method, then create your admin user under Authentication → Users.
        </div>
        <div className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Admin email"
            className="w-full rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none focus:border-gov-accent"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
            className="w-full rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none focus:border-gov-accent"
          />
          <button
            type="submit"
            disabled={isSigningIn}
            className="w-full rounded-lg bg-gov-accent px-6 py-3 text-sm font-semibold text-gov-accent-foreground disabled:opacity-50"
          >
            {isSigningIn ? "Signing in…" : "Sign in"}
          </button>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </form>
    );
  }

  if (user.email?.toLowerCase() !== adminEmail) {
    return (
      <div className="max-w-md rounded-2xl border border-hairline bg-card p-8 shadow-panel">
        <p className="label-caps mb-3 text-destructive">Administrator Access Required</p>
        <h3 className="mb-2 text-2xl font-bold">This account is a normal user</h3>
        <p className="mb-6 text-sm text-muted-foreground">
          {user.email} is signed in, but only the configured administrator account can create
          tenders.
        </p>
        <button
          type="button"
          onClick={signOutUser}
          className="rounded-lg border border-hairline px-5 py-3 text-sm font-semibold hover:bg-surface-strong"
        >
          Sign out and use admin account
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gov-trust/10 px-4 py-3 text-sm">
        <span>Signed in as {user.email}</span>
        <button
          type="button"
          onClick={signOutUser}
          className="font-semibold text-gov-accent hover:underline"
        >
          Sign out
        </button>
      </div>
      {children}
    </div>
  );
}
