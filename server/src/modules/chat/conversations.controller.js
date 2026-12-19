import {
  createConversationWithEmail,
  listConversationsForUser,
  removeConversationForUser,
} from "./conversations.service.js";

export const getConversations = async (req, res) => {
  const conversations = await listConversationsForUser(req.user.id);
  return res.json(conversations);
};

export const createConversation = async (req, res) => {
  const { conversation, created } = await createConversationWithEmail({
    userId: req.user.id,
    email: req.body.email,
  });

  return res.status(created ? 201 : 200).json(conversation);
};

export const deleteConversation = async (req, res) => {
  await removeConversationForUser({
    userId: req.user.id,
    conversationId: req.params.id,
  });

  return res.json({
    message: "Conversa removida com sucesso",
  });
};
