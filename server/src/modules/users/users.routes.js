import { Router } from "express";
import {
  getUser,
  listUsers,
  removeUser,
  updateAvatar,
  updateUserProfile,
} from "./users.controller.js";
import { authenticateToken } from "../../shared/middlewares/authenticate-token.js";
import { validate } from "../../shared/middlewares/validate.js";
import upload from "../../shared/infra/upload.js";
import { userSchema } from "./users.schema.js";

const router = Router();

router.get("/", authenticateToken, listUsers);
router.get("/:id", authenticateToken, getUser);
router.put("/:id", authenticateToken, validate(userSchema), updateUserProfile);
router.delete("/:id", authenticateToken, removeUser);
router.patch(
  "/:id/avatar",
  authenticateToken,
  upload.single("avatar"),
  updateAvatar,
);

export default router;
