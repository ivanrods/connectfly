import { http } from "./http.js";

export function login({ email, password }) {
  return http.post("/api/auth/login", { email, password }, { auth: false });
}

export function register({ name, email, password }) {
  return http.post(
    "/api/auth/register",
    { name, email, password },
    { auth: false },
  );
}
