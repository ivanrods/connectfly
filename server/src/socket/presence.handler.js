import { getPartnerIds } from "../modules/chat/conversations.service.js";
import { isUserOnline } from "../shared/realtime/presence.js";
import { SOCKET_EVENTS } from "../shared/realtime/events.js";

export async function emitPresenceSnapshot(io, userId) {
  const partnerIds = await getPartnerIds(userId);

  for (const partnerId of partnerIds) {
    io.to(`user_${partnerId}`).emit(SOCKET_EVENTS.USER_STATUS, {
      userId,
      isOnline: true,
    });

    if (isUserOnline(partnerId)) {
      io.to(`user_${userId}`).emit(SOCKET_EVENTS.USER_STATUS, {
        userId: partnerId,
        isOnline: true,
      });
    }
  }
}

export async function emitOfflineStatus(io, userId) {
  const partnerIds = await getPartnerIds(userId);

  for (const partnerId of partnerIds) {
    io.to(`user_${partnerId}`).emit(SOCKET_EVENTS.USER_STATUS, {
      userId,
      isOnline: false,
    });
  }
}

export function registerPresenceHandlers(io, socket) {
  // Compat: clientes antigos emitem joinUser(userId). Só aceitamos o próprio usuário.
  socket.on(SOCKET_EVENTS.JOIN_USER, async () => {
    try {
      await emitPresenceSnapshot(io, socket.userId);
    } catch (err) {
      console.error("Erro ao emitir status no joinUser:", err);
    }
  });
}
