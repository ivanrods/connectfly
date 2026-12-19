import { createContext, useContext, useEffect, useState } from "react";
import * as authService from "../services/auth.service.js";
import { getStoredUser, getToken } from "../services/http.js";

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = getToken();
    const userData = getStoredUser();

    if (token && userData) {
      setUser(userData);
    }

    setLoading(false);
  }, []);

  async function signIn({ email, password }) {
    try {
      setLoading(true);
      setError(null);

      const data = await authService.login({ email, password });

      localStorage.setItem("user", JSON.stringify(data.user));
      localStorage.setItem("token", data.token);

      setUser(data.user);
      return data.user;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }

  async function signUp({ name, email, password }) {
    setLoading(true);
    try {
      setError(null);
      const data = await authService.register({ name, email, password });
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }

  function signOut() {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, error, signIn, signUp, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
