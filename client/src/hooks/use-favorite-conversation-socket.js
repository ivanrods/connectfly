import { useSocket } from "../context/socket-context.jsx";
import { useSocketEvent } from "./useSocketEvent.js";
import { SOCKET_EVENTS } from "../lib/socket-events.js";

export function useFavoriteSocket(onFavoriteUpdate) {
  const socket = useSocket();

  useSocketEvent(socket, SOCKET_EVENTS.TOGGLE_FAVORITE, onFavoriteUpdate);
}
