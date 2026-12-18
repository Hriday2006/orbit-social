import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const nextPath = request.nextUrl.searchParams.get("next") || "/";
  const safePath = nextPath === "/reset-password" ? nextPath : "/";

  if (!code) return NextResponse.redirect(new URL("/login?authError=missing_code", request.url));

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error("Supabase auth callback failed.", error);
    return NextResponse.redirect(new URL("/login?authError=callback_failed", request.url));
  }

  return NextResponse.redirect(new URL(safePath, request.url));
}
