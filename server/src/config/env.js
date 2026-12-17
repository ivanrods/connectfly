import dotenv from "dotenv";

dotenv.config();

const requiredKeys = ["SECRET", "DATABASE_URL", "CLIENT_URL"];
const missingKeys = requiredKeys.filter((key) => !process.env[key]);

if (missingKeys.length > 0) {
  throw new Error(
    `Variáveis de ambiente obrigatórias não configuradas: ${missingKeys.join(", ")}`,
  );
}

export const env = Object.freeze({
  secret: process.env.SECRET,
  databaseUrl: process.env.DATABASE_URL,
  clientUrl: process.env.CLIENT_URL,
  port: Number(process.env.PORT) || 3333,
});
