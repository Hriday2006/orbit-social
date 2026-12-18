"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type RecoveryState = "loading" | "ready" | "missing";

export default function ResetPasswordPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [recoveryState, setRecoveryState] = useState<RecoveryState>(() => (supabase ? "loading" : "missing"));
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState(() =>
    supabase ? "" : "Password reset requires a configured Supabase project."
  );
  const [successMessage, setSuccessMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("orbit-theme");
    document.documentElement.dataset.theme = savedTheme === "dark" ? "dark" : "light";
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    const resolveSession = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");
        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError && active) {
            setErrorMessage("This password reset link is invalid or has expired. Please request a new one.");
            setRecoveryState("missing");
            return;
          }
        }

        const { data } = await supabase.auth.getSession();
        if (!active) return;
        if (data.session) {
          setRecoveryState("ready");
        } else {
          setErrorMessage("Your reset link has expired or is missing a valid session. Request a new link from login.");
          setRecoveryState("missing");
        }
      } catch (error) {
        if (!active) return;
        setErrorMessage(
          error instanceof Error ? error.message : "Could not verify your reset link. Request a new one from login."
        );
        setRecoveryState("missing");
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if ((event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") && session) {
        setErrorMessage("");
        setRecoveryState("ready");
      }
    });

    void resolveSession();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password.length < 6) {
      setErrorMessage("Use at least 6 characters for your new password.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("The passwords do not match.");
      return;
    }

    if (!supabase) {
      setErrorMessage("Password reset requires a configured Supabase project.");
      return;
    }

    setBusy(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        console.error("Could not update the account password.", error);
        setErrorMessage(error.message);
        return;
      }
      setSuccessMessage("Password updated! Taking you back to Orbit...");
      window.setTimeout(() => {
        router.replace("/");
        router.refresh();
      }, 900);
    } catch (error) {
      console.error("Could not update the account password.", error);
      setErrorMessage(error instanceof Error ? error.message : "The password could not be updated.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={(event) => void updatePassword(event)}>
        <div className="auth-brand">
          <span className="brand-mark"><span /></span>
          <span>orbit<span className="brand-period">.</span></span>
        </div>
        <span className="auth-eyebrow">ACCOUNT RECOVERY</span>
        <h1>Choose a new password.</h1>

        {recoveryState === "loading" && (
          <p className="auth-description" role="status">Verifying your password reset link...</p>
        )}

        {recoveryState === "missing" && (
          <>
            <p className="auth-description">We could not confirm an active password recovery session.</p>
            {errorMessage && <p className="auth-error" role="alert">{errorMessage}</p>}
            <Link className="primary-button auth-submit" href="/login">
              Back to log in
            </Link>
          </>
        )}

        {recoveryState === "ready" && (
          <>
            <p className="auth-description">Set a new password for your Orbit account.</p>
            <label>
              New password
              <input
                required
                type="password"
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 6 characters"
              />
            </label>
            <label>
              Confirm password
              <input
                required
                type="password"
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Re-enter your new password"
              />
            </label>
            {errorMessage && <p className="auth-error" role="alert">{errorMessage}</p>}
            {successMessage && <p className="auth-message" role="status">{successMessage}</p>}
            <button className="primary-button auth-submit" type="submit" disabled={busy}>
              {busy ? "Updating..." : "Update password"}
            </button>
          </>
        )}
      </form>
    </main>
  );
}
