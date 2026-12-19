import { Op } from "sequelize";
import {
  Conversation,
  User,
  ConversationUser,
  Message,
} from "../../shared/database/models/index.js";
import { badRequest, forbidden, notFound } from "../../shared/errors/AppError.js";
import { getOnlineUsers } from "../../shared/realtime/presence.js";

export async function listConversationsForUser(userId) {
  const conversations = await Conversation.findAll({
    include: [
      {
        model: ConversationUser,
        where: { userId },
        attributes: ["favorite"],
      },
      {
        model: User,
        attributes: ["id", "name", "avatar"],
        through: { attributes: [] },
      },
      {
        model: Message,
        limit: 1,
        order: [["createdAt", "DESC"]],
        include: [
          {
            model: User,
            as: "sender",
            attributes: ["id", "name"],
          },
        ],
      },
      {
        model: Message,
        as: "unreadMessages",
        attributes: ["id"],
        where: {
          isRead: false,
          senderId: { [Op.ne]: userId },
        },
        required: false,
      },
    ],
    order: [["updatedAt", "DESC"]],
  });

  const onlineUsers = getOnlineUsers();

  return conversations.map((conv) => {
    const json = conv.toJSON();

    return {
      ...json,
      unreadCount: json.unreadMessages?.length || 0,
      users: json.users.map((u) => ({
        ...u,
        isOnline: onlineUsers.has(u.id),
      })),
    };
  });
}

export async function createConversationWithEmail({ userId, email }) {
  if (!email) {
    throw badRequest("Email é obrigatório");
  }

  const otherUser = await User.findOne({ where: { email } });

  if (!otherUser) {
    throw notFound("Usuário não encontrado");
  }

  if (otherUser.id === userId) {
    throw badRequest("Não é possível criar conversa consigo mesmo");
  }

  const conversations = await Conversation.findAll({
    include: {
      model: User,
      where: { id: userId },
      through: { attributes: [] },
    },
  });

  for (const conversation of conversations) {
    const users = await conversation.getUsers({
      where: { id: otherUser.id },
    });

    if (users.length > 0) {
      const fullConversation = await Conversation.findByPk(conversation.id, {
        include: {
          model: User,
          attributes: ["id", "name", "avatar"],
          through: { attributes: [] },
        },
      });

      return { conversation: fullConversation, created: false };
    }
  }

  const conversation = await Conversation.create();

  await ConversationUser.bulkCreate([
    { conversationId: conversation.id, userId },
    { conversationId: conversation.id, userId: otherUser.id },
  ]);

  const fullConversation = await Conversation.findByPk(conversation.id, {
    include: {
      model: User,
      attributes: ["id", "name", "avatar"],
      through: { attributes: [] },
    },
  });

  return { conversation: fullConversation, created: true };
}

export async function removeConversationForUser({ userId, conversationId }) {
  const relation = await ConversationUser.findOne({
    where: { userId, conversationId },
  });

  if (!relation) {
    throw notFound("Conversa não encontrada");
  }

  await relation.destroy();
}

export async function getPartnerIds(userId) {
  const participations = await ConversationUser.findAll({
    where: { userId },
    attributes: ["conversationId"],
  });

  if (participations.length === 0) return [];

  const conversationIds = participations.map((p) => p.conversationId);

  const partners = await ConversationUser.findAll({
    where: {
      conversationId: { [Op.in]: conversationIds },
      userId: { [Op.ne]: userId },
    },
    attributes: ["userId"],
  });

  return [...new Set(partners.map((p) => p.userId))];
}

export async function assertConversationParticipant({ conversationId, userId }) {
  const relation = await ConversationUser.findOne({
    where: { userId, conversationId },
    attributes: ["id"],
  });

  if (!relation) {
    throw forbidden("Acesso negado");
  }
}
