import { z } from "zod";

import { idSchema, isoDateSchema } from "./common";

export const driverSchema = z.object({
  id: idSchema,
  code: z.string().length(3).nullable().optional(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  nationality: z.string().min(1).nullable().optional(),
  dateOfBirth: isoDateSchema.nullable().optional(),
});

export type Driver = z.infer<typeof driverSchema>;
