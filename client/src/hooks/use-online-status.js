import { useEffect, useState } from "react";
import { useSocket } from "../context/socket-context.jsx";
import { useSocketEvent } from "./useSocketEvent.js";
import { SOCKET_EVENTS } from "../lib/socket-events.js";

export function useOnlineStatus(currentUserId) {
  const socket = useSocket();
  const [onlineUsers, setOnlineUsers] = useState({});

  const handleUserStatus = ({ userId, isOnline }) => {
    setOnlineUsers((prev) => ({ ...prev, [userId]: isOnline }));
  };

  useSocketEvent(socket, SOCKET_EVENTS.USER_STATUS, handleUserStatus);

  useEffect(() => {
    if (!socket || !currentUserId) return;
    socket.emit(SOCKET_EVENTS.JOIN_USER, currentUserId);
  }, [socket, currentUserId]);

  const isOnline = (userId) => !!onlineUsers[userId];

  return { onlineUsers, isOnline };
}
