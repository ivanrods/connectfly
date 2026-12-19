import { getIO } from "../../socket/index.js";
import { toggleFavorite as toggleFavoriteService } from "./favorites.service.js";

export const toggleFavorite = async (req, res) => {
  const userId = req.user.id;
  const { id: conversationId } = req.params;

  const result = await toggleFavoriteService({ userId, conversationId });

  const io = getIO();
  io.emit("toggleFavorite", {
    conversationId,
    favorite: result.favorite,
    userId,
  });

  return res.json(result);
};
