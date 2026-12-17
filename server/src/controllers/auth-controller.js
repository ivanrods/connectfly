import User from "../shared/database/models/user.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import "dotenv/config";
import { conflict, unauthorized } from "../shared/errors/AppError.js";

export const register = async (req, res) => {
  const { name, email, password } = req.body;

  const userExists = await User.findOne({ where: { email } });

  if (userExists) {
    throw conflict("Este email já está em uso");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  await User.create({
    name,
    email,
    password: hashedPassword,
  });

  return res.status(201).json({
    message: "Usuário registrado com sucesso",
  });
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ where: { email } });

  if (!user) {
    throw unauthorized("Email ou senha inválidos");
  }

  const passwordMatch = await bcrypt.compare(password, user.password);

  if (!passwordMatch) {
    throw unauthorized("Email ou senha inválidos");
  }

  if (!process.env.SECRET) {
    throw new Error("JWT secret não configurado");
  }

  const token = jwt.sign({ id: user.id }, process.env.SECRET, {
    expiresIn: "7d",
  });

  return res.status(200).json({
    message: "Login realizado com sucesso",
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
    },
  });
};
