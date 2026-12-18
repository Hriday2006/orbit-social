import { createBrowserClient } from "@supabase/ssr";

function makeBrowserClient(url: string, key: string, rememberMe: boolean, isSingleton: boolean) {
  return createBrowserClient(url, key, {
    isSingleton,
    cookieOptions: rememberMe ? { maxAge: 60 * 60 * 24 * 365 } : {}
  });
}

let cachedClient: ReturnType<typeof makeBrowserClient> | null = null;

export function createClient(rememberMe = true) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) return null;

  if (rememberMe && typeof window !== "undefined") {
    if (!cachedClient) {
      cachedClient = makeBrowserClient(url, key, true, true);
    }
    return cachedClient;
  }

  return makeBrowserClient(url, key, rememberMe, false);
}
