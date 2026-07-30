import { z } from "zod";
import { BasicIndex, createCollection, localStorageCollectionOptions } from "@tanstack/react-db";
import { create } from "zustand";

const modelConfigSchema = z.object({
  id: z.uuid(),
  providerId: z.string(),
  apiKey: z.string(),
  isActive: z.boolean(),
});

export type ModelConfig = z.infer<typeof modelConfigSchema>;

export const modelConfigCollection = createCollection(
  localStorageCollectionOptions<ModelConfig>({
    storageKey: "modelConfigs",
    getKey(item) {
      return item.id;
    },
    autoIndex: "eager",
    defaultIndexType: BasicIndex,
  }),
);

interface ModelConfigUIStore {
  selectedModelId: string | null;
  setSelectedModelId: (id: string | null) => void;
}

export const useModelConfigUIStore = create<ModelConfigUIStore>((set) => ({
  selectedModelId: null,
  setSelectedModelId: (id) => set({ selectedModelId: id }),
}));
