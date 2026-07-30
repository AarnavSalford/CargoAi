import { z } from "zod";
import { BasicIndex, createCollection, localStorageCollectionOptions } from "@tanstack/react-db";

const projectsSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  directory: z.string(),
});

export type Project = z.infer<typeof projectsSchema>;

export const projectCollection = createCollection(
  localStorageCollectionOptions<Project>({
    storageKey: "projects",
    getKey(item) {
      return item.id;
    },
    autoIndex: "eager",
    defaultIndexType: BasicIndex,
  }),
);
