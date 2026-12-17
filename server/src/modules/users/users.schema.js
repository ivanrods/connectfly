import { z } from "zod";

export const userSchema = z.object({
  name: z.string().trim().min(2, "O nome é obrigatório"),
  email: z
    .string()
    .min(1, "O e-mail é obrigatório")
    .email("Formato de e-mail inválido"),
});
