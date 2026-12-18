import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { mapProfile, type Person, type ProfileRow } from "./types";

export async function getProtectedAppSession(): Promise<{
  authenticatedUser: Person | null;
  supabaseConfigured: boolean;
  profiles: Person[];
  initialError: string;
}> {
  const supabaseConfigured = isSupabaseConfigured();
  if (!supabaseConfigured) {
    return {
      authenticatedUser: null,
      supabaseConfigured: false,
      profiles: [],
      initialError: ""
    };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, username, display_name, bio, avatar_url, website, is_private")
    .eq("id", user.id)
    .maybeSingle();

  const fallbackProfile: ProfileRow = {
    id: user.id,
    username: user.user_metadata.username || `member${user.id.slice(0, 8)}`,
    display_name: user.user_metadata.display_name || user.email?.split("@")[0] || "Orbit member",
    bio: "",
    avatar_url: null,
    website: null,
    is_private: false
  };

  const { data: profileRows, error: peopleError } = await supabase
    .from("profiles")
    .select("id, username, display_name, bio, avatar_url, website, is_private")
    .neq("id", user.id)
    .limit(20);

  return {
    authenticatedUser: mapProfile((profile as ProfileRow | null) || fallbackProfile),
    supabaseConfigured: true,
    profiles: (profileRows || []).map((row) => mapProfile(row as ProfileRow)),
    initialError: profileError?.message || peopleError?.message || ""
  };
}
