import { Router } from "express";
import { requireAuth, requireIt } from "../middleware/auth.js";
import { User } from "../models/User.js";

export const usersRouter = Router();

usersRouter.get("/it-staff", requireAuth, requireIt, async (_req, res) => {
  const users = await User.find({ role: "it" }).select("email role").sort({ email: 1 }).lean();
  res.json({
    items: users.map((u) => ({ id: String(u._id), email: u.email, role: u.role })),
  });
});
