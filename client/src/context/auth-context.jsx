import { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as authService from "../services/auth.service.js";
import { getStoredUser, getToken } from "../services/http.js";

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const storedToken = getToken();
    const storedUser = getStoredUser();

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(storedUser);
    }

    setLoading(false);
  }, []);

  const persistSession = useCallback((nextUser, nextToken) => {
    if (nextUser) {
      localStorage.setItem("user", JSON.stringify(nextUser));
    } else {
      localStorage.removeItem("user");
    }

    if (nextToken) {
      localStorage.setItem("token", nextToken);
    } else {
      localStorage.removeItem("token");
    }
  }, []);

  const updateUserLocal = useCallback((nextUser) => {
    setUser(nextUser);
    if (nextUser) {
      localStorage.setItem("user", JSON.stringify(nextUser));
    } else {
      localStorage.removeItem("user");
    }
  }, []);

  const signIn = useCallback(async ({ email, password }) => {
    try {
      setLoading(true);
      setError(null);

      const data = await authService.login({ email, password });

      persistSession(data.user, data.token);
      setUser(data.user);
      setToken(data.token);
      return data.user;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [persistSession]);

  const signUp = useCallback(async ({ name, email, password }) => {
    setLoading(true);
    try {
      setError(null);
      return await authService.register({ name, email, password });
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(() => {
    persistSession(null, null);
    setUser(null);
    setToken(null);
  }, [persistSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        error,
        signIn,
        signUp,
        signOut,
        updateUserLocal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
