"use client";

import { ArrowRight, MailCheck, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { createClient as createSupabaseClient } from "@/lib/supabase/client";

function formatAuthError(error: unknown): { message: string; isUnconfirmedEmail: boolean } {
  const rawMessage = error instanceof Error ? error.message : String(error || "");
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code || "")
      : "";
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? Number((error as { status?: unknown }).status || 0)
      : 0;

  if (code === "email_not_confirmed" || /email not confirmed/i.test(rawMessage)) {
    return {
      message: "Email not confirmed. Check your inbox for the verification link or resend it below.",
      isUnconfirmedEmail: true
    };
  }
  if (code === "invalid_credentials" || /invalid login credentials/i.test(rawMessage)) {
    return {
      message: "Invalid email or password. Check your credentials or reset your password.",
      isUnconfirmedEmail: false
    };
  }
  if (code === "user_already_exists" || /already registered|already exists/i.test(rawMessage)) {
    return {
      message: "An account with this email already exists. Try logging in instead.",
      isUnconfirmedEmail: false
    };
  }
  if (code === "over_email_send_rate_limit" || status === 429 || /rate limit|too many requests/i.test(rawMessage)) {
    return {
      message: "Too many email requests right now. Please wait a minute and try again.",
      isUnconfirmedEmail: false
    };
  }
  if (code === "weak_password" || /password.*weak|at least/i.test(rawMessage)) {
    return {
      message: rawMessage || "Use a stronger password (at least 6 characters).",
      isUnconfirmedEmail: false
    };
  }

  return {
    message: rawMessage || "The sign-in request could not be completed.",
    isUnconfirmedEmail: false
  };
}

export function LoginForm({
  supabaseConfigured,
  initialError = "",
  initialMessage = "",
  nextPath = "/",
  initialMode = "login"
}: {
  supabaseConfigured: boolean;
  initialError?: string;
  initialMessage?: string;
  nextPath?: string;
  initialMode?: "login" | "signup";
}) {
  const router = useRouter();
  const [rememberMe, setRememberMe] = useState(true);
  const supabase = useMemo(() => createSupabaseClient(rememberMe), [rememberMe]);

  const [authMode, setAuthMode] = useState<"login" | "signup">(initialMode);
  const [forgotPassword, setForgotPassword] = useState(false);
  const [loginName, setLoginName] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [authError, setAuthError] = useState(initialError);
  const [authMessage, setAuthMessage] = useState(initialMessage);
  const [authBusy, setAuthBusy] = useState(false);
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState("");
  const [resendBusy, setResendBusy] = useState(false);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("orbit-theme");
    document.documentElement.dataset.theme = savedTheme === "dark" ? "dark" : "light";
  }, []);

  const safeDestination = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";

  const handleResendConfirmation = async () => {
    const emailToResend = (pendingConfirmationEmail || loginEmail).trim().toLowerCase();
    if (!emailToResend) {
      setAuthError("Enter your email address first so we can resend your confirmation link.");
      return;
    }
    if (!supabase) {
      setAuthError("Email confirmation requires a configured Supabase project.");
      return;
    }

    setResendBusy(true);
    setAuthError("");
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: emailToResend,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeDestination)}`
        }
      });
      if (error) {
        setAuthError(formatAuthError(error).message);
        return;
      }
      setAuthMessage(`Confirmation email sent to ${emailToResend}. Check your inbox and spam folder.`);
    } catch (error) {
      setAuthError(formatAuthError(error).message);
    } finally {
      setResendBusy(false);
    }
  };

  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = loginEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError("Enter a valid email address.");
      return;
    }
    if (!forgotPassword && loginPassword.length < 6) {
      setAuthError("Your password must be at least 6 characters.");
      return;
    }
    if (!forgotPassword && authMode === "signup" && !loginName.trim()) {
      setAuthError("Add your name to create an account.");
      return;
    }

    const handle = email.split("@")[0].replace(/[^a-z0-9._]/g, "") || "orbitfriend";
    const name =
      authMode === "signup"
        ? loginName.trim()
        : handle.replace(/[._]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

    setAuthError("");
    setAuthMessage("");
    setPendingConfirmationEmail("");
    setAuthBusy(true);
    try {
      if (supabaseConfigured && !supabase) {
        setAuthError("Supabase is configured on the server but missing from the browser. Check the NEXT_PUBLIC environment variables.");
        return;
      }
      if (!supabase && forgotPassword) {
        setAuthError("Password reset is available after you connect Supabase.");
        return;
      }
      if (supabase && forgotPassword) {
        try {
          await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/reset-password`
          });
        } catch (resetError) {
          console.warn("Password reset request returned an error (kept neutral for privacy).", resetError);
        }
        setAuthMessage("If an account exists for that email, we sent a password reset link.");
        return;
      }
      if (supabase && authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: loginPassword,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeDestination)}`,
            data: { display_name: name, username: handle }
          }
        });
        if (error) throw error;
        if (data.session && data.user) {
          router.replace(safeDestination);
          router.refresh();
          return;
        }
        setPendingConfirmationEmail(email);
        setAuthMessage("Check your email to confirm your account before logging in.");
        return;
      }
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password: loginPassword });
        if (error) throw error;
        if (!data.user) throw new Error("Supabase did not return a signed-in user.");
        router.replace(safeDestination);
        router.refresh();
        return;
      }
      router.replace(safeDestination);
    } catch (error) {
      console.error("Sign-in request failed.", error);
      const formatted = formatAuthError(error);
      setAuthError(formatted.message);
      if (formatted.isUnconfirmedEmail) {
        setPendingConfirmationEmail(email);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={(event) => void submitAuth(event)}>
        <div className="auth-brand">
          <span className="brand-mark"><span /></span>
          <span>orbit<span className="brand-period">.</span></span>
        </div>
        <span className="auth-eyebrow">
          {forgotPassword ? "ACCOUNT RECOVERY" : authMode === "login" ? "GOOD TO SEE YOU" : "FIND YOUR PEOPLE"}
        </span>
        <h1>{forgotPassword ? "Reset your password." : authMode === "login" ? "Welcome back." : "Make yourself at home."}</h1>
        <p className="auth-description">
          {forgotPassword
            ? "We’ll email you a secure link to choose a new password."
            : authMode === "login"
              ? "Log in to catch up with your corner of Orbit."
              : "Create your account and start sharing little moments."}
        </p>

        {!forgotPassword && authMode === "signup" && (
          <label>
            Your name
            <input
              required
              value={loginName}
              onChange={(event) => setLoginName(event.target.value)}
              placeholder="Alex Morgan"
              autoComplete="name"
            />
          </label>
        )}

        <label>
          Email address
          <input
            type="email"
            required
            value={loginEmail}
            onChange={(event) => setLoginEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </label>

        {!forgotPassword && (
          <label>
            Password
            <input
              type="password"
              required
              minLength={6}
              value={loginPassword}
              onChange={(event) => setLoginPassword(event.target.value)}
              placeholder="At least 6 characters"
              autoComplete={authMode === "login" ? "current-password" : "new-password"}
            />
          </label>
        )}

        {!forgotPassword && authMode === "login" && supabaseConfigured && (
          <label className="remember-me">
            <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} />
            Remember me
          </label>
        )}

        {!forgotPassword && authMode === "login" && supabaseConfigured && (
          <button
            className="forgot-password-link"
            type="button"
            onClick={() => {
              setForgotPassword(true);
              setAuthError("");
              setAuthMessage("");
              setPendingConfirmationEmail("");
            }}
          >
            Forgot password?
          </button>
        )}

        {authError && <p className="auth-error" role="alert">{authError}</p>}
        {authMessage && <p className="auth-message" role="status">{authMessage}</p>}

        {pendingConfirmationEmail && supabaseConfigured && (
          <div className="auth-resend-box" role="region" aria-label="Email confirmation help">
            <div className="auth-resend-copy">
              <MailCheck size={16} />
              <span>Didn&apos;t get the email for <b>{pendingConfirmationEmail}</b>?</span>
            </div>
            <button
              type="button"
              className="outline-button"
              disabled={resendBusy}
              onClick={() => void handleResendConfirmation()}
            >
              <RefreshCw size={13} />
              <span>{resendBusy ? "Sending..." : "Resend confirmation email"}</span>
            </button>
          </div>
        )}

        <button className="primary-button auth-submit" type="submit" disabled={authBusy}>
          {authBusy
            ? "Please wait..."
            : forgotPassword
              ? "Send reset link"
              : authMode === "login"
                ? "Log in"
                : supabaseConfigured
                  ? "Create account"
                  : "Continue in demo mode"}
          <ArrowRight size={16} />
        </button>

        <p className="auth-switch">
          {forgotPassword ? "Remembered your password?" : authMode === "login" ? "New around here?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => {
              if (forgotPassword) setForgotPassword(false);
              else setAuthMode(authMode === "login" ? "signup" : "login");
              setAuthError("");
              setAuthMessage("");
              setPendingConfirmationEmail("");
            }}
          >
            {forgotPassword || authMode === "signup" ? "Log in" : "Create an account"}
          </button>
        </p>

        <p className="auth-note">
          {supabaseConfigured
            ? "Your account is secured by Supabase Auth. Passwords are never stored by this app."
            : "Demo mode: credentials are not sent to a server and changes are only kept for this session. Configure Supabase for real accounts."}
        </p>
      </form>
    </main>
  );
}
