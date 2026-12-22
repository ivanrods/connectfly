import { useEffect } from "react";
import { useSocket } from "../context/socket-context.jsx";
import { useSocketEvent } from "./useSocketEvent.js";
import { SOCKET_EVENTS } from "../lib/socket-events.js";

export function useConversationSocket(conversationId, onNewMessage) {
  const socket = useSocket();

  useEffect(() => {
    if (!socket || !conversationId) return;

    socket.emit(SOCKET_EVENTS.JOIN_CONVERSATION, conversationId);

    return () => {
      socket.emit(SOCKET_EVENTS.LEAVE_CONVERSATION, conversationId);
    };
  }, [socket, conversationId]);

  useSocketEvent(socket, SOCKET_EVENTS.NEW_MESSAGE, onNewMessage);
}
