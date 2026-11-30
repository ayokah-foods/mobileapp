import { ChatWorkspace } from "@/components/chat/ChatWorkspace";

export const instant = false;

export default function CustomerChatPage() {
  return <ChatWorkspace basePath="/account/chat" />;
}
