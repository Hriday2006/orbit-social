import { ReelsView } from "@/components/orbit/reels-view";

export default async function ReelDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ReelsView focusReelId={decodeURIComponent(id)} />;
}
