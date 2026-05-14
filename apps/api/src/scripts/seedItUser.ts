import "dotenv/config";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { User } from "../models/User.js";

const mongoUri = process.env.MONGODB_URI;
const email = process.env.IT_SEED_EMAIL;
const password = process.env.IT_SEED_PASSWORD;

async function main() {
  if (!mongoUri) {
    throw new Error("MONGODB_URI is not set");
  }
  if (!email || !password) {
    throw new Error("IT_SEED_EMAIL and IT_SEED_PASSWORD must be set in apps/api/.env");
  }
  await mongoose.connect(mongoUri);
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    console.log("IT user already exists:", email);
    await mongoose.disconnect();
    return;
  }
  const passwordHash = await bcrypt.hash(password, 10);
  await User.create({ email: email.toLowerCase(), passwordHash, role: "it" });
  console.log("Created IT user:", email);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
