import { z } from "zod";

import { idSchema } from "./common";

export const circuitSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  locality: z.string().min(1).nullable().optional(),
  country: z.string().min(1),
  url: z.string().min(1).nullable().optional(),
  latitude: z.number().finite().min(-90).max(90).nullable().optional(),
  longitude: z.number().finite().min(-180).max(180).nullable().optional(),
});

export type Circuit = z.infer<typeof circuitSchema>;
