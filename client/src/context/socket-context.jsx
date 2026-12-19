import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useProfile } from "../hooks/use-profile";
import { API_URL } from "../services/http.js";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const { user } = useProfile();

  // Conecta o socket
  useEffect(() => {
    const socketInstance = io(API_URL, {
      withCredentials: true,
      auth: {
        token: localStorage.getItem("token"),
      },
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  // Entra na sala do usuário (inclusive após reconexão)
  useEffect(() => {
    if (!socket || !user?.id) return;
    const onConnect = () => socket.emit("joinUser", user.id);
    socket.on("connect", onConnect);
    if (socket.connected) onConnect();
    return () => socket.off("connect", onConnect);
  }, [socket, user?.id]);

  return (
    <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSocket() {
  return useContext(SocketContext);
}
