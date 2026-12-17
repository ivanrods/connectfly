import jwt from "jsonwebtoken";
import "dotenv/config";
import { unauthorized } from "../shared/errors/AppError.js";

export function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) {
    throw unauthorized("Token não fornecido.");
  }

  let verified;
  try {
    verified = jwt.verify(token, process.env.SECRET);
  } catch {
    throw unauthorized("Token inválido ou expirado.");
  }

  req.user = verified;
  next();
}
