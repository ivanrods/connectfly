import { useCallback, useEffect, useRef, useState } from "react";
import { useProfile } from "../../../hooks/use-profile.js";
import { useConversations } from "../../../hooks/use-conversations.js";
import { useMessages, useSendMessage } from "../../../hooks/use-messages.js";
import { useConversationSocket } from "../../../hooks/use-conversation-socket.js";
import { useReadReceiptSocket } from "../../../hooks/use-read-receipt-socket.js";
import { useUnreadSocket } from "../../../hooks/use-unread-socket.js";
import { useFavoriteSocket } from "../../../hooks/use-favorite-conversation-socket.js";
import { useFavoriteConversation } from "../../../hooks/use-favorite-conversation.js";
import { useConversationsSocket } from "../../../hooks/use-conversations-socket.js";
import { useSocket } from "../../../context/socket-context.jsx";
import { useAlert } from "../../../context/alert-context.jsx";
import { SOCKET_EVENTS } from "../../../lib/socket-events.js";

export function useChatController() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [openProfile, setOpenProfile] = useState(false);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);

  const { showAlert } = useAlert();
  const socket = useSocket();

  const {
    user,
    loading: loadingProfile,
    error: errorProfile,
    updateUser,
    deleteUser,
    uploadAvatar,
    refetchUser,
  } = useProfile();

  const {
    conversations,
    loading: loadingConversations,
    error: errorConversations,
    createConversation,
    updateConversation,
    deleteConversation,
    updateFavorite,
    clearUnread,
    incrementUnread,
  } = useConversations();

  const {
    messages,
    setMessages,
    loading: loadingMessages,
    error: errorMessages,
    loadMore,
    hasMore,
  } = useMessages(selectedConversation?.id);

  const {
    sendMessage,
    loading: loadingSendMessage,
    error: errorSendMessage,
  } = useSendMessage(selectedConversation?.id);

  const {
    toggleFavorite,
    loading: loadingFavorite,
    error: errorFavorite,
  } = useFavoriteConversation();

  const handleConversationUpdate = useCallback(
    ({ lastMessage }) => {
      updateConversation(lastMessage);
    },
    [updateConversation],
  );

  useConversationsSocket(handleConversationUpdate);

  const handleSendMessage = useCallback(
    async (content) => {
      const newMessage = await sendMessage(content);
      if (newMessage) {
        setMessages((prev) =>
          prev.some((m) => m.id === newMessage.id)
            ? prev
            : [...prev, newMessage],
        );
      }
    },
    [sendMessage, setMessages],
  );

  const handleDeleteConversation = useCallback(
    async (conversationId) => {
      try {
        const res = await deleteConversation(conversationId);

        setSelectedConversation((prev) =>
          prev?.id === conversationId ? null : prev,
        );

        showAlert(res.message, "success");
      } catch (err) {
        showAlert(err.message, "error");
      }
    },
    [deleteConversation, showAlert],
  );

  const handleFavoriteUpdate = useCallback(
    ({ conversationId, favorite }) => {
      updateFavorite({ conversationId, favorite });

      setSelectedConversation((prev) =>
        prev?.id === conversationId
          ? {
              ...prev,
              favorite,
            }
          : prev,
      );
    },
    [updateFavorite],
  );

  useFavoriteSocket(handleFavoriteUpdate);

  const handleToggleFavorite = useCallback(
    async (conversationId) => {
      await toggleFavorite(conversationId);
    },
    [toggleFavorite],
  );

  const handleUnread = useCallback(
    ({ conversationId, senderId }) => {
      if (!user?.id) return;
      if (senderId === user.id) return;
      if (selectedConversation?.id === conversationId) return;

      incrementUnread(conversationId);
    },
    [selectedConversation?.id, user?.id, incrementUnread],
  );

  const handleNewMessage = useCallback(
    (newMessage) => {
      setMessages((prev) =>
        prev.some((m) => m.id === newMessage.id) ? prev : [...prev, newMessage],
      );

      if (newMessage.sender.id !== user.id) {
        socket?.emit(SOCKET_EVENTS.MARK_CONVERSATION_READ, {
          conversationId: newMessage.conversationId,
          userId: user.id,
        });
      }
    },
    [setMessages, user?.id, socket],
  );

  const handleMessagesRead = useCallback(
    ({ messageIds }) => {
      setMessages((prev) =>
        prev.map((msg) =>
          messageIds.includes(msg.id) ? { ...msg, isRead: true } : msg,
        ),
      );
    },
    [setMessages],
  );

  useConversationSocket(selectedConversation?.id, handleNewMessage);
  useReadReceiptSocket(selectedConversation?.id, handleMessagesRead);
  useUnreadSocket(handleUnread);

  useEffect(() => {
    if (!selectedConversation) return;
    clearUnread(selectedConversation.id);
  }, [selectedConversation, clearUnread]);

  const shownErrorRef = useRef(null);

  useEffect(() => {
    const firstError = [
      errorConversations,
      errorMessages,
      errorSendMessage,
      errorProfile,
      errorFavorite,
    ].find(Boolean);

    if (!firstError) return;
    if (shownErrorRef.current === firstError) return;

    shownErrorRef.current = firstError;
    showAlert(firstError, "error");
  }, [
    errorConversations,
    errorMessages,
    errorSendMessage,
    errorProfile,
    errorFavorite,
    showAlert,
  ]);

  const handleOpenSidebar = useCallback(() => setSidebarOpen(true), []);
  const handleCloseSidebar = useCallback(() => setSidebarOpen(false), []);
  const handleOpenModal = useCallback(() => setModalOpen(true), []);
  const handleCloseModal = useCallback(() => setModalOpen(false), []);
  const handleOpenProfile = useCallback(() => setOpenProfile(true), []);
  const handleCloseProfile = useCallback(() => setOpenProfile(false), []);
  const handleOpenImage = useCallback((url) => setSelectedImage(url), []);
  const handleCloseImage = useCallback(() => setSelectedImage(null), []);

  return {
    user,
    loadingProfile,
    conversations,
    loadingConversations,
    selectedConversation,
    setSelectedConversation,
    messages,
    loadingMessages,
    hasMore,
    loadMore,
    loadingSendMessage,
    loadingFavorite,
    sidebarOpen,
    modalOpen,
    openProfile,
    selectedImage,
    createConversation,
    updateUser,
    deleteUser,
    uploadAvatar,
    refetchUser,
    handleSendMessage,
    handleDeleteConversation,
    handleToggleFavorite,
    handleOpenSidebar,
    handleCloseSidebar,
    handleOpenModal,
    handleCloseModal,
    handleOpenProfile,
    handleCloseProfile,
    handleOpenImage,
    handleCloseImage,
  };
}
