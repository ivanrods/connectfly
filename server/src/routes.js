import { Router } from "express";
import authRoutes from "./modules/auth/auth.routes.js";
import userRoutes from "./modules/users/users.routes.js";
import conversationRoutes from "./routes/conversations-routes.js";
import uploadRoutes from "./routes/upload-routes.js";

const router = Router();

router.use("/api/auth", authRoutes);
router.use("/api/user", userRoutes);
router.use("/api/conversations", conversationRoutes);
router.use("/files", uploadRoutes);

export default router;
