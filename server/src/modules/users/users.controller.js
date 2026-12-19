import {
  deleteUser,
  getUserById,
  listDiscoverableUsers,
  updateUser,
  updateUserAvatar,
} from "./users.service.js";

export const listUsers = async (req, res) => {
  const result = await listDiscoverableUsers({
    authUserId: req.user.id,
    page: req.query.page,
    limit: req.query.limit,
    search: req.query.search || "",
  });

  return res.status(200).json(result);
};

export const getUser = async (req, res) => {
  const user = await getUserById(req.params.id);
  return res.status(200).json(user);
};

export const updateUserProfile = async (req, res) => {
  const user = await updateUser({
    id: req.params.id,
    authUserId: req.user.id,
    name: req.body.name,
    email: req.body.email,
  });

  return res.json({
    message: "Perfil atualizado com sucesso",
    user,
  });
};

export const removeUser = async (req, res) => {
  await deleteUser({
    id: req.params.id,
    authUserId: req.user.id,
  });

  return res.json({
    message: "Usuário deletado com sucesso",
  });
};

export const updateAvatar = async (req, res) => {
  const avatar = await updateUserAvatar({
    id: req.params.id,
    authUserId: req.user.id,
    file: req.file,
  });

  return res.json({
    message: "Avatar atualizado com sucesso",
    avatar,
  });
};
