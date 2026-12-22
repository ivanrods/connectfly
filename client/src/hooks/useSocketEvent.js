import { useEffect } from "react";

export function useSocketEvent(socket, event, handler) {
  useEffect(() => {
    if (!socket || !handler) return;

    socket.on(event, handler);

    return () => {
      socket.off(event, handler);
    };
  }, [socket, event, handler]);
}
