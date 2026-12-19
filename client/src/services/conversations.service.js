import { http } from "./http.js";

export function listConversations() {
  return http.get("/api/conversations");
}

export function createConversation(email) {
  return http.post("/api/conversations", { email });
}

export function deleteConversation(id) {
  return http.del(`/api/conversations/${id}`);
}

export function toggleFavorite(id) {
  return http.patch(`/api/conversations/${id}/favorite`);
}
