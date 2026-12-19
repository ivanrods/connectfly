import { useCallback, useEffect, useState } from "react";
import * as conversationsService from "../services/conversations.service.js";

export function useConversations() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchConversations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await conversationsService.listConversations();

      const formatted = data.map((conv) => ({
        ...conv,
        unreadCount: conv.unreadCount || 0,
        favorite:
          conv.favorite ?? conv.conversation_users?.[0]?.favorite ?? false,
      }));

      setConversations(formatted);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  const createConversation = useCallback(async (email) => {
    try {
      setError(null);

      const conversation = await conversationsService.createConversation(email);

      setConversations((prev) => {
        const exists = prev.some((c) => c.id === conversation.id);
        if (exists) return prev;
        return [conversation, ...prev];
      });

      return conversation;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  const updateConversation = useCallback((newMessage) => {
    setConversations((prev) => {
      const updated = prev.map((conv) =>
        conv.id === newMessage.conversationId
          ? {
              ...conv,
              messages: [newMessage],
              updatedAt: newMessage.createdAt,
              unreadCount: conv.unreadCount ?? 0,
            }
          : conv,
      );

      return updated.sort(
        (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt),
      );
    });
  }, []);

  const deleteConversation = useCallback(async (conversationId) => {
    try {
      setError(null);

      const data = await conversationsService.deleteConversation(conversationId);

      setConversations((prev) => prev.filter((c) => c.id !== conversationId));

      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  const updateFavorite = useCallback(({ conversationId, favorite }) => {
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === conversationId
          ? {
              ...conv,
              favorite,
            }
          : conv,
      ),
    );
  }, []);

  const incrementUnread = useCallback((conversationId) => {
    setConversations((prev) => {
      const exists = prev.some((c) => c.id === conversationId);

      if (!exists) return prev;

      return prev.map((conv) =>
        conv.id === conversationId
          ? { ...conv, unreadCount: (conv.unreadCount || 0) + 1 }
          : conv,
      );
    });
  }, []);

  const clearUnread = useCallback((conversationId) => {
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv,
      ),
    );
  }, []);

  return {
    conversations,
    setConversations,
    updateFavorite,
    deleteConversation,
    incrementUnread,
    clearUnread,
    loading,
    error,
    createConversation,
    refetch: fetchConversations,
    updateConversation,
  };
}
