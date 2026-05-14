import mongoose from "mongoose";
import type { UserRole } from "../types/auth.js";

export interface IUser {
  email: string;
  passwordHash: string;
  role: UserRole;
}

const userSchema = new mongoose.Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, required: true, enum: ["employee", "it"] },
  },
  { timestamps: true }
);

userSchema.index({ email: 1 }, { unique: true });

export const User = mongoose.model<IUser>("User", userSchema);
