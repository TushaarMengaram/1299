import jwt, { type SignOptions } from "jsonwebtoken";
import type { UserRole } from "../types/auth.js";

const secret = process.env.JWT_SECRET;
const expiresIn = process.env.JWT_EXPIRES_IN ?? "7d";

export interface AccessTokenClaims {
  sub: string;
  role: UserRole;
}

export function signToken(userId: string, role: UserRole): string {
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }
  return jwt.sign({ sub: userId, role }, secret, { expiresIn } as SignOptions);
}

export function verifyToken(token: string): AccessTokenClaims {
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }
  const decoded = jwt.verify(token, secret);
  if (typeof decoded === "string" || !decoded || typeof decoded !== "object") {
    throw new Error("Invalid token payload");
  }
  const sub = (decoded as jwt.JwtPayload).sub;
  const role = (decoded as jwt.JwtPayload).role as UserRole | undefined;
  if (!sub || (role !== "employee" && role !== "it")) {
    throw new Error("Invalid token claims");
  }
  return { sub, role };
}
