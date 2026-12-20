import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/auth-context.jsx";
import * as usersService from "../services/users.service.js";

export function useProfile() {
  const { user, token, signOut, updateUserLocal } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchUser = useCallback(async () => {
    if (!token || !user?.id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await usersService.getUser(user.id);
      updateUserLocal(data);
    } catch (err) {
      console.error(err);
      setError(err.message);
      if (err.status === 401 || err.status === 403) {
        signOut();
      }
    } finally {
      setLoading(false);
    }
  }, [token, user?.id, signOut, updateUserLocal]);

  const updateUser = useCallback(
    async (payload) => {
      if (!user?.id) throw new Error("Usuário não autenticado");

      try {
        setLoading(true);
        setError(null);

        const data = await usersService.updateUser(user.id, payload);
        updateUserLocal(data.user);
        return data;
      } catch (err) {
        setError(err.message);
        if (err.status === 401) signOut();
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [user?.id, signOut, updateUserLocal],
  );

  const deleteUser = useCallback(async () => {
    if (!user?.id) throw new Error("Usuário não autenticado");

    try {
      setLoading(true);
      setError(null);

      const data = await usersService.deleteUser(user.id);
      signOut();
      return data;
    } catch (err) {
      setError(err.message);
      if (err.status === 401) signOut();
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user?.id, signOut]);

  const uploadAvatar = useCallback(
    async (file) => {
      if (!user?.id) throw new Error("Usuário não autenticado");

      try {
        setLoading(true);
        setError(null);

        if (!file) throw new Error("Nenhuma imagem selecionada");

        const data = await usersService.uploadAvatar(user.id, file);
        updateUserLocal({ ...user, avatar: data.avatar });
        return data;
      } catch (err) {
        setError(err.message);
        if (err.status === 401) signOut();
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [user, signOut, updateUserLocal],
  );

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  return {
    user,
    loading,
    error,
    refetchUser: fetchUser,
    setUser: updateUserLocal,
    updateUser,
    deleteUser,
    uploadAvatar,
  };
}
