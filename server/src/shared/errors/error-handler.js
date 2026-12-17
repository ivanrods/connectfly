import { AppError } from "./AppError.js";

function normalizeError(error) {
  if (error instanceof AppError) return error;

  if (error?.name === "ZodError") {
    return new AppError(400, "Dados inválidos", error.issues ?? error.errors);
  }

  if (error?.name === "SequelizeUniqueConstraintError") {
    return new AppError(409, "Este email já está em uso");
  }

  return new AppError(500, "Erro interno do servidor");
}

export function errorHandler(error, req, res, next) {
  const normalized = normalizeError(error);

  if (normalized.statusCode >= 500) {
    console.error(error);
  }

  const body = { message: normalized.message };
  if (normalized.details !== undefined) body.errors = normalized.details;

  return res.status(normalized.statusCode).json(body);
}
