import { login, register } from "./auth.service.js";

export const registerUser = async (req, res) => {
  await register(req.body);

  return res.status(201).json({
    message: "Usuário registrado com sucesso",
  });
};

export const loginUser = async (req, res) => {
  const session = await login(req.body);

  return res.status(200).json({
    message: "Login realizado com sucesso",
    ...session,
  });
};
