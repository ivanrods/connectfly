import { getIO } from "../../socket/index.js";
import { createMessage, listMessages } from "./messages.service.js";

function emitReadEvents({ conversationId, readBy, readResult }) {
  if (readResult.messageIds.length === 0) return;

  const io = getIO();

  io.to(`conversation_${conversationId}`).emit("messagesRead", {
    conversationId,
    messageIds: readResult.messageIds,
    readBy,
  });

  for (const senderId of readResult.senderIds) {
    io.to(`user_${senderId}`).emit("messagesRead", {
      conversationId,
      messageIds: readResult.bySender.get(senderId) || [],
      readBy,
    });
  }
}

export const getMessages = async (req, res) => {
  const { id: conversationId } = req.params;
  const userId = req.user.id;

  const result = await listMessages({
    conversationId,
    userId,
    page: req.query.page,
    limit: req.query.limit,
  });

  emitReadEvents({
    conversationId,
    readBy: userId,
    readResult: result.readResult,
  });

  return res.json({
    messages: result.messages,
    page: result.page,
    totalPages: result.totalPages,
    totalMessages: result.totalMessages,
  });
};

export const postMessage = async (req, res) => {
  const { id: conversationId } = req.params;
  const userId = req.user.id;
  const { content } = req.body || {};

  const imageUrl = req.file?.path ?? null;
  const imagePublicId = req.file?.filename ?? null;

  const { message, recipientIds } = await createMessage({
    conversationId,
    userId,
    content,
    imageUrl,
    imagePublicId,
  });

  const io = getIO();
  io.to(`conversation_${conversationId}`).emit("newMessage", message);
  io.emit("conversationUpdated", {
    conversationId,
    lastMessage: message,
  });

  for (const recipientId of recipientIds) {
    io.to(`user_${recipientId}`).emit("unreadMessage", {
      conversationId,
      senderId: userId,
    });
  }

  return res.status(201).json(message);
};
