import { z } from "zod";

import { idSchema, isoDateSchema } from "./common";

export const driverSchema = z.object({
  id: idSchema,
  number: z.number().int().positive().nullable().optional(),
  code: z.string().length(3).nullable().optional(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  nationality: z.string().min(1).nullable().optional(),
  dateOfBirth: isoDateSchema.nullable().optional(),
  url: z.string().min(1).nullable().optional(),
});

export type Driver = z.infer<typeof driverSchema>;
