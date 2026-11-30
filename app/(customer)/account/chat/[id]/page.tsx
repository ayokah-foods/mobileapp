import { ChatWorkspace } from "@/components/chat/ChatWorkspace";

export const instant = false;

export default async function CustomerChatConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ChatWorkspace key={id} id={id} basePath="/account/chat" />;
}
