import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../../shared/database/models/user.js";
import { conflict, unauthorized } from "../../shared/errors/AppError.js";
import { env } from "../../config/env.js";

const SALT_ROUNDS = 10;
const TOKEN_EXPIRES_IN = "7d";

export async function register({ name, email, password }) {
  const userExists = await User.findOne({ where: { email } });

  if (userExists) {
    throw conflict("Este email já está em uso");
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  await User.create({
    name,
    email,
    password: hashedPassword,
  });
}

export async function login({ email, password }) {
  const user = await User.findOne({ where: { email } });

  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw unauthorized("Email ou senha inválidos");
  }

  const token = jwt.sign({ id: user.id }, env.secret, {
    expiresIn: TOKEN_EXPIRES_IN,
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
    },
  };
}
