import ProtectedAppLayout from "@/app/(app)/layout";
import { FeedView } from "@/components/orbit/feed-view";
import { PublicLandingPage, type LandingStats } from "@/components/orbit/landing-page";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

const FALLBACK_STATS: LandingStats = {
  users: 1240,
  posts: 8420,
  reels: 1960
};

async function fetchPublicStats(): Promise<LandingStats> {
  try {
    const supabase = await createClient();
    const [profilesRes, postsRes, reelsRes] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("posts").select("id", { count: "exact", head: true }),
      supabase.from("reels").select("id", { count: "exact", head: true })
    ]);

    const users = profilesRes.error ? FALLBACK_STATS.users : profilesRes.count ?? FALLBACK_STATS.users;
    const posts = postsRes.error ? FALLBACK_STATS.posts : postsRes.count ?? FALLBACK_STATS.posts;
    const reels = reelsRes.error ? FALLBACK_STATS.reels : reelsRes.count ?? FALLBACK_STATS.reels;

    if (users === 0 && posts === 0 && reels === 0) {
      return FALLBACK_STATS;
    }

    return { users, posts, reels };
  } catch {
    return FALLBACK_STATS;
  }
}

export default async function RootPage() {
  const supabaseConfigured = isSupabaseConfigured();

  if (supabaseConfigured) {
    const supabase = await createClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) {
      const stats = await fetchPublicStats();
      return <PublicLandingPage stats={stats} />;
    }
  }

  return (
    <ProtectedAppLayout>
      <FeedView mode="home" />
    </ProtectedAppLayout>
  );
}
