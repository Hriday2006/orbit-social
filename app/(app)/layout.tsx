import { OrbitShell } from "@/components/orbit-shell";
import { OrbitProvider } from "@/lib/orbit/context";
import { getProtectedAppSession } from "@/lib/orbit/server-data";

export default async function ProtectedAppLayout({ children }: { children: React.ReactNode }) {
  const session = await getProtectedAppSession();

  return (
    <OrbitProvider
      authenticatedUser={session.authenticatedUser}
      supabaseConfigured={session.supabaseConfigured}
      profiles={session.profiles}
      initialError={session.initialError}
    >
      <OrbitShell>{children}</OrbitShell>
    </OrbitProvider>
  );
}
