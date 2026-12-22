import { useCallback } from "react";
import { useSocket } from "../context/socket-context.jsx";
import { useSocketEvent } from "./useSocketEvent.js";
import { SOCKET_EVENTS } from "../lib/socket-events.js";

export function useReadReceiptSocket(conversationId, onMessagesRead) {
  const socket = useSocket();

  const handler = useCallback(
    (data) => {
      if (data.conversationId === conversationId) {
        onMessagesRead(data);
      }
    },
    [conversationId, onMessagesRead],
  );

  useSocketEvent(socket, SOCKET_EVENTS.MESSAGES_READ, handler);
}
