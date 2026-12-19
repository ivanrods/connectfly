import { useCallback, useEffect, useRef, useState } from "react";
import * as messagesService from "../services/messages.service.js";

export function useMessages(conversationId) {
  const [messages, setMessages] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const loadingRef = useRef(false);

  const fetchMessages = useCallback(
    async (pageNumber = 1) => {
      if (!conversationId) return;

      try {
        setLoading(true);
        setError(null);

        const data = await messagesService.listMessages(conversationId, {
          page: pageNumber,
          limit: 20,
        });

        if (pageNumber === 1) {
          setMessages(data.messages);
        } else {
          setMessages((prev) => {
            const existingIds = new Set(prev.map((m) => m.id));
            const uniqueNew = data.messages.filter((m) => !existingIds.has(m.id));
            return [...uniqueNew, ...prev];
          });
        }

        setHasMore(pageNumber < data.totalPages);
        setPage(pageNumber);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        loadingRef.current = false;
      }
    },
    [conversationId],
  );

  useEffect(() => {
    if (!conversationId) return;

    setMessages([]);
    setPage(1);
    setHasMore(true);
    loadingRef.current = false;

    fetchMessages(1);
  }, [conversationId, fetchMessages]);

  const loadMore = useCallback(() => {
    if (!hasMore || loading || loadingRef.current) return;
    loadingRef.current = true;
    fetchMessages(page + 1);
  }, [hasMore, loading, fetchMessages, page]);

  return {
    messages,
    setMessages,
    loading,
    error,
    loadMore,
    hasMore,
  };
}

export function useSendMessage(conversationId) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const sendMessage = useCallback(
    async ({ content = "", image = null }) => {
      if (!content.trim() && !image) return;
      if (!conversationId) return;

      try {
        setLoading(true);
        setError(null);

        return await messagesService.sendMessage(conversationId, {
          content,
          image,
        });
      } catch (err) {
        setError(err.message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [conversationId],
  );

  return { sendMessage, loading, error };
}
