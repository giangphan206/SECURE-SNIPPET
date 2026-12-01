import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

router.get("/me", requireAuth, (req, res) => {
  const { id, username, role } = req.currentUser;
  res.json({
    user: { id, username, role },
  });
});

export default router;
