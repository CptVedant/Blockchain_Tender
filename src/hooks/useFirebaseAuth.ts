import { useEffect, useState } from "react";
import type { User } from "firebase/auth";

export function useFirebaseAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};

    import("@/lib/firebase")
      .then(({ firebaseAuth }) => {
        if (!active) return;
        import("firebase/auth").then(({ onAuthStateChanged }) => {
          unsubscribe = onAuthStateChanged(firebaseAuth, (nextUser) => {
            if (!active) return;
            setUser(nextUser);
            setIsLoading(false);
          });
        });
      })
      .catch((authError: unknown) => {
        if (!active) return;
        setError(authError instanceof Error ? authError.message : "Firebase could not load.");
        setIsLoading(false);
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function signIn(email: string, password: string) {
    setError(null);
    try {
      const [{ firebaseAuth }, { signInWithEmailAndPassword }] = await Promise.all([
        import("@/lib/firebase"),
        import("firebase/auth"),
      ]);
      await signInWithEmailAndPassword(firebaseAuth, email, password);
    } catch (authError) {
      setError(formatAuthError(authError));
      throw authError;
    }
  }

  async function signUp(name: string, email: string, password: string) {
    setError(null);
    try {
      const [{ firebaseAuth }, { createUserWithEmailAndPassword, updateProfile }] =
        await Promise.all([import("@/lib/firebase"), import("firebase/auth")]);
      const result = await createUserWithEmailAndPassword(firebaseAuth, email, password);
      await updateProfile(result.user, { displayName: name.trim() });
    } catch (authError) {
      setError(formatAuthError(authError));
      throw authError;
    }
  }

  async function signOutUser() {
    const [{ firebaseAuth }, { signOut }] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/auth"),
    ]);
    await signOut(firebaseAuth);
  }

  return { user, isLoading, error, signIn, signUp, signOutUser };
}

function formatAuthError(error: unknown) {
  const code =
    typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";

  if (code.includes("auth/invalid-credential") || code.includes("auth/user-not-found")) {
    return "This account does not exist or the password is incorrect.";
  }
  if (code.includes("auth/configuration-not-found")) {
    return "Firebase Email/Password sign-in is not enabled. Enable it in Firebase Console → Authentication → Sign-in method.";
  }
  if (code.includes("auth/too-many-requests")) {
    return "Firebase temporarily blocked sign-in attempts. Wait a few minutes and try again.";
  }
  if (code.includes("auth/network-request-failed")) {
    return "Firebase could not be reached. Check your internet connection and reload the page.";
  }
  return error instanceof Error ? error.message : "Sign-in failed.";
}
