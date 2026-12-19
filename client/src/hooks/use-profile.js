import { useCallback, useEffect, useState } from "react";
import { getStoredUser, getToken } from "../services/http.js";
import * as usersService from "../services/users.service.js";

export function useProfile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const getAuthData = () => {
    const token = getToken();
    const parsedUser = getStoredUser();

    if (!token || !parsedUser) {
      return null;
    }

    return { token, parsedUser };
  };

  const fetchUser = useCallback(async () => {
    const auth = getAuthData();

    if (!auth) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await usersService.getUser(auth.parsedUser.id);
      setUser(data);
    } catch (err) {
      console.error(err);
      setUser(null);
      setError(err.message);
      localStorage.clear();
    } finally {
      setLoading(false);
    }
  }, []);

  const updateUser = useCallback(async (payload) => {
    try {
      setLoading(true);
      setError(null);

      const auth = getAuthData();
      const data = await usersService.updateUser(auth.parsedUser.id, payload);

      setUser(data.user);
      localStorage.setItem("user", JSON.stringify(data.user));

      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteUser = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const auth = getAuthData();
      const data = await usersService.deleteUser(auth.parsedUser.id);

      localStorage.clear();
      setUser(null);
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const uploadAvatar = useCallback(async (file) => {
    try {
      setLoading(true);
      setError(null);

      if (!file) throw new Error("Nenhuma imagem selecionada");

      const auth = getAuthData();
      const data = await usersService.uploadAvatar(auth.parsedUser.id, file);

      setUser((prev) => {
        const updatedUser = { ...prev, avatar: data.avatar };
        localStorage.setItem("user", JSON.stringify(updatedUser));
        return updatedUser;
      });

      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  return {
    user,
    loading,
    error,
    refetchUser: fetchUser,
    setUser,
    updateUser,
    deleteUser,
    uploadAvatar,
  };
}
