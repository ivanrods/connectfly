import { z } from "zod";

export const createMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .max(300, "A mensagem pode ter no máximo 300 caracteres")
    .optional()
    .or(z.literal("")),
});
