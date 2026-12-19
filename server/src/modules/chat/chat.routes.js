import { Router } from "express";
import { authenticateToken } from "../../shared/middlewares/authenticate-token.js";
import upload from "../../shared/infra/upload.js";
import {
  createConversation,
  deleteConversation,
  getConversations,
} from "./conversations.controller.js";
import { getMessages, postMessage } from "./messages.controller.js";
import { toggleFavorite } from "./favorites.controller.js";

const router = Router();

router.use(authenticateToken);
router.get("/", getConversations);
router.post("/", createConversation);
router.delete("/:id", deleteConversation);
router.get("/:id/messages", getMessages);
router.post("/:id/messages", upload.single("image"), postMessage);
router.patch("/:id/favorite", toggleFavorite);

export default router;
