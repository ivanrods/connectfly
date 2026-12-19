import { http } from "./http.js";

export function listMessages(conversationId, { page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  return http.get(`/api/conversations/${conversationId}/messages?${params.toString()}`);
}

export function sendMessage(conversationId, { content = "", image = null } = {}) {
  const formData = new FormData();
  if (content) formData.append("content", content);
  if (image) formData.append("image", image);

  return http.post(`/api/conversations/${conversationId}/messages`, formData, {
    isFormData: true,
  });
}
