import { http } from "./http.js";

export function getUser(id) {
  return http.get(`/api/user/${id}`);
}

export function listUsers({ page = 1, limit = 50, search = "" } = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search) params.set("search", search);

  return http.get(`/api/user?${params.toString()}`);
}

export function updateUser(id, payload) {
  return http.put(`/api/user/${id}`, payload);
}

export function deleteUser(id) {
  return http.del(`/api/user/${id}`);
}

export function uploadAvatar(id, file) {
  const formData = new FormData();
  formData.append("avatar", file);

  return http.patch(`/api/user/${id}/avatar`, formData, { isFormData: true });
}
