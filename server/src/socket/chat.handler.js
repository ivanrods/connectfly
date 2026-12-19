import { assertConversationParticipant } from "../modules/chat/conversations.service.js";
import { markConversationAsRead } from "../modules/chat/messages.service.js";
import { SOCKET_EVENTS } from "../shared/realtime/events.js";

function emitReadEvents(io, { conversationId, readBy, readResult }) {
  if (readResult.messageIds.length === 0) return;

  io.to(`conversation_${conversationId}`).emit(SOCKET_EVENTS.MESSAGES_READ, {
    conversationId,
    messageIds: readResult.messageIds,
    readBy,
  });

  for (const senderId of readResult.senderIds) {
    io.to(`user_${senderId}`).emit(SOCKET_EVENTS.MESSAGES_READ, {
      conversationId,
      messageIds: readResult.bySender.get(senderId) || [],
      readBy,
    });
  }
}

export function registerChatHandlers(io, socket) {
  socket.on(SOCKET_EVENTS.JOIN_CONVERSATION, async (conversationId) => {
    try {
      await assertConversationParticipant({
        conversationId,
        userId: socket.userId,
      });
      socket.join(`conversation_${conversationId}`);
    } catch (err) {
      console.error("Erro ao entrar na conversa:", err.message);
    }
  });

  socket.on(SOCKET_EVENTS.LEAVE_CONVERSATION, (conversationId) => {
    socket.leave(`conversation_${conversationId}`);
  });

  socket.on(SOCKET_EVENTS.MARK_CONVERSATION_READ, async ({ conversationId } = {}) => {
    try {
      const readResult = await markConversationAsRead({
        conversationId,
        userId: socket.userId,
      });

      emitReadEvents(io, {
        conversationId,
        readBy: socket.userId,
        readResult,
      });
    } catch (err) {
      console.error("Erro ao marcar mensagens como lidas:", err.message);
    }
  });
}
