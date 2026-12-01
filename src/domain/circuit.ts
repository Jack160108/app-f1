import { z } from "zod";

import { idSchema } from "./common";

export const circuitSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  locality: z.string().min(1).nullable().optional(),
  country: z.string().min(1),
});

export type Circuit = z.infer<typeof circuitSchema>;
