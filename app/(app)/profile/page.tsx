import { redirect } from "next/navigation";
import { getProtectedAppSession } from "@/lib/orbit/server-data";
import { demoUser } from "@/lib/orbit/types";

export default async function ProfileIndexPage() {
  const session = await getProtectedAppSession();
  const handle = session.authenticatedUser?.handle || demoUser.handle;
  redirect(`/profile/${encodeURIComponent(handle)}`);
}
