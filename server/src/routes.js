import { Router } from "express";
import authRoutes from "./modules/auth/auth.routes.js";
import userRoutes from "./modules/users/users.routes.js";
import chatRoutes from "./modules/chat/chat.routes.js";

const router = Router();

router.use("/api/auth", authRoutes);
router.use("/api/user", userRoutes);
router.use("/api/users", userRoutes); // alias canônico/compatibilidade
router.use("/api/conversations", chatRoutes);

export default router;
