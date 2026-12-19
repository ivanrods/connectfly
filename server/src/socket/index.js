import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import "dotenv/config";
import { env } from "../config/env.js";
import {
  addOnlineSocket,
  getOnlineUsers,
  removeOnlineSocket,
} from "../shared/realtime/presence.js";
import {
  emitOfflineStatus,
  emitPresenceSnapshot,
  registerPresenceHandlers,
} from "./presence.handler.js";
import { registerChatHandlers } from "./chat.handler.js";

let io;

export { getOnlineUsers };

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
      const decoded = jwt.verify(token, env.secret);
      userId = decoded.id;
    } catch {
      socket.disconnect();
      return;
    }

    socket.userId = userId;
    addOnlineSocket(userId, socket.id);
    socket.join(`user_${userId}`);

    try {
      await emitPresenceSnapshot(io, userId);
    } catch (err) {
      console.error("Erro ao emitir status online:", err);
    }

    registerPresenceHandlers(io, socket);
    registerChatHandlers(io, socket);

    socket.on("disconnect", async () => {
      const wentOffline = removeOnlineSocket(socket.userId, socket.id);
      if (!wentOffline) return;

      try {
        await emitOfflineStatus(io, socket.userId);
      } catch (err) {
        console.error("Erro ao emitir status offline:", err);
      }
    });
  });
}

export function getIO() {
  if (!io) throw new Error("Socket não inicializado");
  return io;
}
