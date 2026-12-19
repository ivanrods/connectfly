import { ConversationUser } from "../../shared/database/models/index.js";
import { notFound } from "../../shared/errors/AppError.js";

export async function toggleFavorite({ userId, conversationId }) {
  const relation = await ConversationUser.findOne({
    where: { userId, conversationId },
  });

  if (!relation) {
    throw notFound("Conversa não encontrada");
  }

  relation.favorite = !relation.favorite;
  await relation.save();

  return { favorite: relation.favorite };
}
