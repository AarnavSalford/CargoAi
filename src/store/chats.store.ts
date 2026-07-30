import type { MessageType } from "@/types";
import { z } from "zod";
import { BasicIndex, createCollection, localStorageCollectionOptions } from "@tanstack/react-db";
import { create } from "zustand";

const chatMessage = z.any() as z.ZodType<MessageType>;

export const chatSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  projectId: z.string().uuid(),
  messages: z.array(chatMessage),
});

export type Chat = z.infer<typeof chatSchema>;

export const chatsCollection = createCollection(
  localStorageCollectionOptions<Chat>({
    storageKey: "chats",
    getKey(item) {
      return item.id;
    },
    autoIndex: "eager",
    defaultIndexType: BasicIndex,
  }),
);

interface ChatStore {
  selectedChatId: string | null;
  setSelectedChatId: (id: string | null) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  selectedChatId: null,
  setSelectedChatId: (id) => set({ selectedChatId: id }),
}));
