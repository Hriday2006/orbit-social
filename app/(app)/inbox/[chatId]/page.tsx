import { InboxView } from "@/components/orbit/inbox-view";

export default async function InboxChatPage({
  params
}: {
  params: Promise<{ chatId: string }>;
}) {
  const { chatId } = await params;
  return <InboxView activeChatId={decodeURIComponent(chatId)} />;
}
