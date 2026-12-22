import { Box, Button } from "@mui/material";
import { CreateConversation } from "./Chat/components/CreateConversation.jsx";
import { Sidebar } from "./Chat/components/Sidebar.jsx";
import { MessageInput } from "./Chat/components/MessageInput.jsx";
import { ChatHeader } from "./Chat/components/ChatHeader.jsx";
import { MessageList } from "./Chat/components/MessageList.jsx";
import { EditProfile } from "../components/EditProfile.jsx";
import { ImageViewer } from "../components/ImageViewer.jsx";
import LoadingPage from "../components/LoadingPage.jsx";
import { useChatController } from "./Chat/hooks/useChatController.js";

export default function Chat() {
  const {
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
  } = useChatController();

  if (loadingProfile) {
    return <LoadingPage />;
  }

  return (
    <Box display="flex" height="100dvh">
      <Box>
        <Sidebar
          open={sidebarOpen}
          onClose={handleCloseSidebar}
          conversations={conversations}
          loading={loadingConversations}
          selectedConversation={selectedConversation}
          setSelectedConversation={setSelectedConversation}
          user={user}
          userId={user.id}
          onAddConversation={handleOpenModal}
          handleProfile={handleOpenProfile}
        />
        <CreateConversation
          open={modalOpen}
          onClose={handleCloseModal}
          onCreate={createConversation}
        />
        <EditProfile
          open={openProfile}
          onClose={handleCloseProfile}
          user={user}
          updateProfile={updateUser}
          updateAvatar={uploadAvatar}
          refetchUser={refetchUser}
          deleteUser={deleteUser}
          loading={loadingProfile}
          onOpenImage={handleOpenImage}
        />
        <ImageViewer image={selectedImage} onClose={handleCloseImage} />
      </Box>

      <Box flex={1} display="flex" flexDirection="column">
        {!selectedConversation ? (
          <Box
            flex={1}
            display="flex"
            alignItems="center"
            justifyContent="center"
          >
            <Button variant="text" onClick={handleOpenSidebar}>
              Selecione uma conversa
            </Button>
          </Box>
        ) : (
          <>
            <ChatHeader
              conversation={selectedConversation}
              userId={user.id}
              onMenuClick={handleOpenSidebar}
              onDelete={handleDeleteConversation}
              onToggleFavorite={handleToggleFavorite}
              onOpenImage={handleOpenImage}
              loadingFavorite={loadingFavorite}
            />
            <MessageList
              messages={messages}
              loading={loadingMessages}
              userId={user.id}
              onOpenImage={handleOpenImage}
              loadMore={loadMore}
              hasMore={hasMore}
            />

            <MessageInput
              disabled={!selectedConversation}
              onSend={handleSendMessage}
              loading={loadingSendMessage}
            />
          </>
        )}
      </Box>
    </Box>
  );
}
