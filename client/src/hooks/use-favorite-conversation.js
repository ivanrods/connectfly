import { useCallback, useState } from "react";
import * as conversationsService from "../services/conversations.service.js";

export function useFavoriteConversation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const toggleFavorite = useCallback(async (conversationId) => {
    if (!conversationId) return;
    try {
      setLoading(true);
      setError(null);
      return await conversationsService.toggleFavorite(conversationId);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  return { toggleFavorite, error, loading };
}
