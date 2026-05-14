import { Router } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import { User } from "../models/User.js";
import { signToken } from "../auth/jwt.js";
import { requireAuth } from "../middleware/auth.js";

const registerBody = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const loginBody = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const authRouter = Router();

authRouter.post("/register", async (req, res) => {
  const parsed = registerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ error: { message: "Validation failed", details: parsed.error.flatten() } });
    return;
  }
  const { email, password } = parsed.data;
  const existing = await User.findOne({ email });
  if (existing) {
    res.status(409).json({ error: { message: "Email already registered" } });
    return;
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ email, passwordHash, role: "employee" });
  const token = signToken(user.id, user.role);
  res.status(201).json({
    token,
    user: { id: user.id, email: user.email, role: user.role },
  });
});

authRouter.post("/login", async (req, res) => {
  const parsed = loginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ error: { message: "Validation failed", details: parsed.error.flatten() } });
    return;
  }
  const { email, password } = parsed.data;
  const user = await User.findOne({ email });
  if (!user) {
    res.status(401).json({ error: { message: "Invalid email or password" } });
    return;
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    res.status(401).json({ error: { message: "Invalid email or password" } });
    return;
  }
  const token = signToken(user.id, user.role);
  res.json({
    token,
    user: { id: user.id, email: user.email, role: user.role },
  });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.auth!.id).select("email role");
  if (!user) {
    res.status(404).json({ error: { message: "User not found" } });
    return;
  }
  res.json({ id: user.id, email: user.email, role: user.role });
});
