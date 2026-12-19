import { Op } from "sequelize";
import User from "../../shared/database/models/user.js";
import { ConversationUser } from "../../shared/database/models/index.js";
import cloudinary from "../../shared/config/cloudinary.js";
import {
  badRequest,
  forbidden,
  notFound,
} from "../../shared/errors/AppError.js";

const USER_PUBLIC_ATTRIBUTES = ["id", "name", "email", "avatar"];
const USER_PROFILE_ATTRIBUTES = [...USER_PUBLIC_ATTRIBUTES, "createdAt"];

function assertOwnership(authUserId, targetUserId) {
  if (authUserId !== targetUserId) {
    throw forbidden("Você não pode modificar outro usuário");
  }
}

export async function listDiscoverableUsers({
  authUserId,
  page = 1,
  limit = 20,
  search = "",
}) {
  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
  const offset = (safePage - 1) * safeLimit;

  const myConversations = await ConversationUser.findAll({
    where: { userId: authUserId },
    attributes: ["conversationId"],
  });

  const conversationIds = myConversations.map((c) => c.conversationId);

  const connectedUsers = await ConversationUser.findAll({
    where: {
      conversationId: { [Op.in]: conversationIds },
      userId: { [Op.ne]: authUserId },
    },
    attributes: ["userId"],
  });

  const connectedUserIds = connectedUsers.map((c) => c.userId);

  const where = {
    id: {
      [Op.ne]: authUserId,
      ...(connectedUserIds.length > 0 && {
        [Op.notIn]: connectedUserIds,
      }),
    },
  };

  if (search) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { email: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const { count, rows } = await User.findAndCountAll({
    where,
    attributes: USER_PUBLIC_ATTRIBUTES,
    limit: safeLimit,
    offset,
    order: [["name", "ASC"]],
  });

  return {
    users: rows,
    hasMore: offset + safeLimit < count,
    total: count,
  };
}

export async function getUserById(id) {
  if (!id) throw badRequest("ID do usuário é obrigatório");

  const user = await User.findByPk(id, {
    attributes: USER_PROFILE_ATTRIBUTES,
  });

  if (!user) throw notFound("Usuário não encontrado");

  return user;
}

export async function updateUser({ id, authUserId, name, email }) {
  if (!id) throw badRequest("ID do usuário é obrigatório");
  assertOwnership(authUserId, id);

  const user = await User.findByPk(id);
  if (!user) throw notFound("Usuário não encontrado");

  await user.update({ name, email });

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    createdAt: user.createdAt,
  };
}

export async function deleteUser({ id, authUserId }) {
  if (!id) throw badRequest("ID do usuário é obrigatório");
  assertOwnership(authUserId, id);

  const user = await User.findByPk(id);
  if (!user) throw notFound("Usuário não encontrado");

  await user.destroy();
}

export async function updateUserAvatar({ id, authUserId, file }) {
  if (!id) throw badRequest("ID do usuário é obrigatório");
  assertOwnership(authUserId, id);
  if (!file) throw badRequest("Avatar é obrigatório");

  const user = await User.findByPk(id);
  if (!user) throw notFound("Usuário não encontrado");

  if (user.avatarPublicId) {
    await cloudinary.uploader.destroy(user.avatarPublicId);
  }

  user.avatar = file.path;
  user.avatarPublicId = file.filename;
  await user.save();

  return user.avatar;
}
