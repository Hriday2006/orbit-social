import { PostDetailView } from "@/components/orbit/post-detail-view";

export default async function PostDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PostDetailView postId={decodeURIComponent(id)} />;
}
