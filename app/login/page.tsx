import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ authError?: string; next?: string; deleted?: string; mode?: string }>;
}) {
  const { authError, next, deleted, mode } = await searchParams;
  const supabaseConfigured = isSupabaseConfigured();

  if (supabaseConfigured) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      redirect(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
    }
  }

  const initialError =
    authError === "missing_code"
      ? "The email verification link is incomplete. Request a new link and try again."
      : authError === "callback_failed"
        ? "We could not verify that email link. Request a new one and try again."
        : "";

  const initialMessage = deleted === "1" ? "Your account has been deleted." : "";
  const initialMode = mode === "signup" ? "signup" : "login";

  return (
    <LoginForm
      supabaseConfigured={supabaseConfigured}
      initialError={initialError}
      initialMessage={initialMessage}
      nextPath={next || "/"}
      initialMode={initialMode}
    />
  );
}
