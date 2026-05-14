import type { RequestHandler } from "express";
import { verifyToken } from "../auth/jwt.js";

export const requireAuth: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: { message: "Missing or invalid Authorization header" } });
    return;
  }
  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ error: { message: "Missing token" } });
    return;
  }
  try {
    const payload = verifyToken(token);
    req.auth = { id: payload.sub, role: payload.role };
    next();
  } catch {
    res.status(401).json({ error: { message: "Invalid or expired token" } });
  }
};

export const requireIt: RequestHandler = (req, res, next) => {
  if (!req.auth) {
    res.status(401).json({ error: { message: "Unauthorized" } });
    return;
  }
  if (req.auth.role !== "it") {
    res.status(403).json({ error: { message: "IT role required" } });
    return;
  }
  next();
};
