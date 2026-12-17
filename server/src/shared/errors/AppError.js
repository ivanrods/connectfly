export class AppError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    if (details !== undefined) this.details = details;
  }
}

export const badRequest = (message, details) => new AppError(400, message, details);
export const unauthorized = (message = "Não autorizado") => new AppError(401, message);
export const forbidden = (message = "Acesso negado") => new AppError(403, message);
export const notFound = (message = "Não encontrado") => new AppError(404, message);
export const conflict = (message = "Conflito") => new AppError(409, message);
