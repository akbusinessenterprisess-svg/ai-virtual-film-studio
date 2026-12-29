import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { Aperture, LockKeyhole, LogOut, Mail, ShieldCheck, UserRound } from "lucide-react";
import { auth, db, firebaseConfigured } from "../lib/firebase";

type AccessStatus = "pending" | "active" | "suspended" | "expired" | "unavailable" | "owner-unverified";

export function AuthGate({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(firebaseConfigured);
  const [accessStatus, setAccessStatus] = useState<AccessStatus>("pending");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const firestore = db;
    if (!auth || !firestore) return;
    return onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setChecking(Boolean(nextUser));
      setError("");
      if (!nextUser) {
        setAccessStatus("pending");
        setChecking(false);
        return;
      }
      try {
        const token = await nextUser.getIdTokenResult();
        const isOwnerEmail = nextUser.email?.toLowerCase() === "akbusinessenterprisess@gmail.com";
        if (isOwnerEmail && token.claims.email_verified === true) {
          setAccessStatus("active");
        } else if (isOwnerEmail) {
          setAccessStatus("owner-unverified");
        } else if (token.claims.admin === true) {
          setAccessStatus("active");
        } else {
          const profile = await getDoc(doc(firestore, "users", nextUser.uid));
          const savedStatus = profile.exists() ? profile.data().status : "pending";
          setAccessStatus(
            savedStatus === "active" || savedStatus === "suspended" || savedStatus === "expired"
              ? savedStatus
              : "pending",
          );
        }
      } catch {
        setAccessStatus("unavailable");
        setError("We could not verify your access right now. Please try signing out and back in.");
      } finally {
        setChecking(false);
      }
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
          status: "pending",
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
        <h1>{mode === "signin" ? "Welcome back." : "Request studio access."}</h1>
        <p>{mode === "signin" ? "Sign in to check your production workspace access." : "Create an account. The studio owner will review and activate access after payment confirmation."}</p>
        {mode === "signup" && <label><UserRound size={15} /> Full name<input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} /></label>}
        <label><Mail size={15} /> Email address<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label><LockKeyhole size={15} /> Password<input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} /></label>
        {error && <div className="auth-error">{error}</div>}
        <button className="primary-button auth-submit" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create access request"}</button>
        <div className="auth-switch">{mode === "signin" ? "New to the studio?" : "Already have an account?"} <button type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); }}>{mode === "signin" ? "Request access" : "Sign in"}</button></div>
      </form>
    </div>
  );

  if (accessStatus !== "active") {
    const messages: Record<Exclude<AccessStatus, "active">, { title: string; body: string }> = {
      pending: { title: "Your access request is pending.", body: "Your account has been created, but your private studio is not active yet. The owner must verify payment and approve your account." },
      "owner-unverified": { title: "Verify your owner email.", body: "We found the studio owner account. Verify this email address to activate owner access, then sign out and sign back in." },
      suspended: { title: "Your studio access is paused.", body: "Please contact the studio owner to review or restore your access." },
      expired: { title: "Your subscription has expired.", body: "Contact the studio owner to arrange renewal and reactivate your workspace." },
      unavailable: { title: "Access could not be verified.", body: "Please try again shortly. Your workspace remains locked until account status can be checked securely." },
    };
    const message = messages[accessStatus];
    return <div className="access-screen"><div className="access-card"><div className="access-icon"><ShieldCheck size={30} /></div><div className="eyebrow">AI VIRTUAL FILM STUDIO</div><h1>{message.title}</h1><p>{message.body}</p>{error && <div className="auth-error">{error}</div>}{notice && <div className="auth-notice">{notice}</div>}{accessStatus === "owner-unverified" && <button className="primary-button" onClick={async () => { try { await sendEmailVerification(user!); setNotice("Verification email sent. Check your inbox and spam folder."); } catch (err) { setError(err instanceof Error ? err.message : "Could not send verification email."); } }}>Send verification email</button>}<button className="secondary-button" onClick={() => void signOut(auth!)}><LogOut size={15} /> Sign out</button></div></div>;
  }

  return <><div className="auth-session-bar"><span>Signed in as <b>{user.displayName || user.email}</b></span><button onClick={() => void signOut(auth!)}><LogOut size={14} /> Sign out</button></div>{children}</>;
}
