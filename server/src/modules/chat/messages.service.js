import { Op } from "sequelize";
import { Message, Conversation, User } from "../../shared/database/models/index.js";
import { badRequest, forbidden } from "../../shared/errors/AppError.js";

async function assertConversationParticipant(conversationId, userId) {
  const conversation = await Conversation.findOne({
    where: { id: conversationId },
    include: {
      model: User,
      where: { id: userId },
      attributes: ["id"],
    },
  });

  if (!conversation) {
    throw forbidden("Acesso negado");
  }

  return conversation;
}

async function markUnreadMessages({ conversationId, userId }) {
  const unreadMessages = await Message.findAll({
    where: {
      conversationId,
      senderId: { [Op.ne]: userId },
      isRead: false,
    },
    attributes: ["id", "senderId"],
  });

  if (unreadMessages.length === 0) {
    return { messageIds: [], senderIds: [], bySender: new Map() };
  }

  const messageIds = unreadMessages.map((m) => m.id);

  await Message.update(
    { isRead: true },
    { where: { id: { [Op.in]: messageIds } } },
  );

  const bySender = new Map();
  for (const msg of unreadMessages) {
    const list = bySender.get(msg.senderId) || [];
    list.push(msg.id);
    bySender.set(msg.senderId, list);
  }

  return {
    messageIds,
    senderIds: [...bySender.keys()],
    bySender,
  };
}

export async function markConversationAsRead({ conversationId, userId }) {
  await assertConversationParticipant(conversationId, userId);
  return markUnreadMessages({ conversationId, userId });
}

export async function listMessages({ conversationId, userId, page = 1, limit = 20 }) {
  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
  const offset = (safePage - 1) * safeLimit;

  await assertConversationParticipant(conversationId, userId);

  const { rows, count } = await Message.findAndCountAll({
    where: { conversationId },
    include: [
      {
        model: User,
        as: "sender",
        attributes: ["id", "name", "avatar"],
      },
    ],
    order: [["createdAt", "DESC"]],
    limit: safeLimit,
    offset,
  });

  const readResult = await markUnreadMessages({ conversationId, userId });

  return {
    messages: rows.reverse(),
    page: safePage,
    totalPages: Math.ceil(count / safeLimit),
    totalMessages: count,
    readResult,
  };
}

export async function createMessage({
  conversationId,
  userId,
  content,
  imageUrl = null,
  imagePublicId = null,
}) {
  if (!content && !imageUrl) {
    throw badRequest("Mensagem vazia");
  }

  const conversation = await assertConversationParticipant(conversationId, userId);

  const message = await Message.create({
    conversationId,
    senderId: userId,
    content,
    imageUrl,
    imagePublicId,
    isRead: false,
  });

  conversation.changed("updatedAt", true);
  await conversation.save();

  const fullMessage = await Message.findByPk(message.id, {
    include: [
      {
        model: User,
        as: "sender",
        attributes: ["id", "name", "avatar"],
      },
    ],
  });

  const users = await conversation.getUsers({
    attributes: ["id"],
  });

  const recipientIds = users
    .map((u) => u.id)
    .filter((id) => id !== userId);

  return { message: fullMessage, recipientIds };
}
