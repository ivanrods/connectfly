import { Server } from "socket.io";
import "dotenv/config";
import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import { Message, Conversation, User, ConversationUser } from "../shared/database/models/index.js";
import {
  addOnlineSocket,
  getOnlineUsers,
  isUserOnline,
  removeOnlineSocket,
} from "../shared/realtime/presence.js";

let io;

export { getOnlineUsers };

async function getPartnerIds(userId) {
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

async function emitUserStatus(userId, isOnline) {
  const partnerIds = await getPartnerIds(userId);

  partnerIds.forEach((partnerId) => {
    io.to(`user_${partnerId}`).emit("userStatus", { userId, isOnline });
  });
}

export function setupSocket(server) {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.on("connection", async (socket) => {
    let userId;

    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        socket.disconnect();
        return;
      }
      const decoded = jwt.verify(token, process.env.SECRET);
      userId = decoded.id;
    } catch {
      socket.disconnect();
      return;
    }

    socket.userId = userId;
    addOnlineSocket(userId, socket.id);
    socket.join(`user_${userId}`);

    try {
      const partnerIds = await getPartnerIds(userId);

      partnerIds.forEach((partnerId) => {
        io.to(`user_${partnerId}`).emit("userStatus", { userId, isOnline: true });
      });

      partnerIds.forEach((partnerId) => {
        if (isUserOnline(partnerId)) {
          io.to(`user_${userId}`).emit("userStatus", {
            userId: partnerId,
            isOnline: true,
          });
        }
      });
    } catch (err) {
      console.error("Erro ao emitir status online:", err);
    }

    socket.on("joinUser", async (requestedUserId) => {
      socket.join(`user_${requestedUserId}`);

      try {
        const partnerIds = await getPartnerIds(requestedUserId);

        partnerIds.forEach((partnerId) => {
          if (isUserOnline(partnerId)) {
            io.to(`user_${requestedUserId}`).emit("userStatus", {
              userId: partnerId,
              isOnline: true,
            });
          }
        });
      } catch (err) {
        console.error("Erro ao emitir status no joinUser:", err);
      }
    });

    socket.on("joinConversation", (conversationId) => {
      socket.join(`conversation_${conversationId}`);
    });

    socket.on("leaveConversation", (conversationId) => {
      socket.leave(`conversation_${conversationId}`);
    });

    socket.on("markConversationRead", async ({ conversationId, userId: requestedUserId }) => {
      try {
        const conversation = await Conversation.findOne({
          where: { id: conversationId },
          include: {
            model: User,
            where: { id: requestedUserId },
          },
        });

        if (!conversation) return;

        const unreadMessages = await Message.findAll({
          where: {
            conversationId,
            senderId: { [Op.ne]: requestedUserId },
            isRead: false,
          },
          attributes: ["id", "senderId"],
        });

        if (unreadMessages.length === 0) return;

        const unreadIds = unreadMessages.map((m) => m.id);

        await Message.update(
          { isRead: true },
          { where: { id: { [Op.in]: unreadIds } } },
        );

        io.to(`conversation_${conversationId}`).emit("messagesRead", {
          conversationId,
          messageIds: unreadIds,
          readBy: requestedUserId,
        });

        const senderIds = [...new Set(unreadMessages.map((m) => m.senderId))];
        senderIds.forEach((senderId) => {
          io.to(`user_${senderId}`).emit("messagesRead", {
            conversationId,
            messageIds: unreadMessages
              .filter((m) => m.senderId === senderId)
              .map((m) => m.id),
            readBy: requestedUserId,
          });
        });
      } catch (err) {
        console.error("Erro ao marcar mensagens como lidas:", err);
      }
    });

    socket.on("disconnect", async () => {
      const wentOffline = removeOnlineSocket(socket.userId, socket.id);
      if (wentOffline) {
        try {
          await emitUserStatus(socket.userId, false);
        } catch (err) {
          console.error("Erro ao emitir status offline:", err);
        }
      }
    });
  });
}

export function getIO() {
  if (!io) throw new Error("Socket não inicializado");
  return io;
}
