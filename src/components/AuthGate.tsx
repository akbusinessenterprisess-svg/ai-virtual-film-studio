import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { Aperture, LockKeyhole, LogOut, Mail, UserRound } from "lucide-react";
import { auth, db, firebaseConfigured } from "../lib/firebase";

export function AuthGate({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(firebaseConfigured);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setChecking(false);
    });
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!auth || !db) return;
    setBusy(true);
    setError("");
    try {
      if (mode === "signup") {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) await updateProfile(credential.user, { displayName: name.trim() });
        await setDoc(doc(db, "users", credential.user.uid), {
          displayName: name.trim(),
          email: email.trim().toLowerCase(),
          accountType: "customer",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to complete account request.");
    } finally {
      setBusy(false);
    }
  }

  if (!firebaseConfigured) {
    return <>{children}<div className="firebase-demo-banner">DEMO MODE · Firebase is not configured yet. Customer sign-in and cloud accounts are not active.</div></>;
  }
  if (checking) return <div className="auth-loading">Checking your studio account…</div>;
  if (!user) return (
    <div className="auth-screen">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-brand"><Aperture size={27} /><span>AI VIRTUAL FILM STUDIO</span></div>
        <div className="eyebrow">DIGITAL BUSINESS AI TECHNOLOGIES</div>
        <h1>{mode === "signin" ? "Welcome back." : "Create your workspace."}</h1>
        <p>{mode === "signin" ? "Sign in to continue to your production workspace." : "Create a customer account to start your virtual production journey."}</p>
        {mode === "signup" && <label><UserRound size={15} /> Full name<input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} /></label>}
        <label><Mail size={15} /> Email address<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label><LockKeyhole size={15} /> Password<input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} /></label>
        {error && <div className="auth-error">{error}</div>}
        <button className="primary-button auth-submit" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}</button>
        <div className="auth-switch">{mode === "signin" ? "New to the studio?" : "Already have an account?"} <button type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); }}>{mode === "signin" ? "Create account" : "Sign in"}</button></div>
      </form>
    </div>
  );

  return <><div className="auth-session-bar"><span>Signed in as <b>{user.displayName || user.email}</b></span><button onClick={() => void signOut(auth!)}><LogOut size={14} /> Sign out</button></div>{children}</>;
}
