import { z } from "zod";

import { idSchema } from "./common";

export const constructorSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  nationality: z.string().min(1).nullable().optional(),
  url: z.string().min(1).nullable().optional(),
});

export type Constructor = z.infer<typeof constructorSchema>;
