import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./auth-context.jsx";
import { API_URL } from "../services/http.js";
import { SOCKET_EVENTS } from "../lib/socket-events.js";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const { user, token } = useAuth();

  useEffect(() => {
    if (!token) {
      setSocket(null);
      return;
    }

    const socketInstance = io(API_URL, {
      withCredentials: true,
      auth: { token },
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
      setSocket(null);
    };
  }, [token]);

  useEffect(() => {
    if (!socket || !user?.id) return;

    const onConnect = () => socket.emit(SOCKET_EVENTS.JOIN_USER, user.id);
    socket.on("connect", onConnect);
    if (socket.connected) onConnect();

    return () => {
      socket.off("connect", onConnect);
    };
  }, [socket, user?.id]);

  return (
    <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSocket() {
  return useContext(SocketContext);
}
