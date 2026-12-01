import { z } from "zod";

export const seasonSchema = z.object({
  year: z.number().int().min(1950),
});

export type Season = z.infer<typeof seasonSchema>;
