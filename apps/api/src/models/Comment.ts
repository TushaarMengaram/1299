import mongoose from "mongoose";

export interface IComment {
  ticket: mongoose.Types.ObjectId;
  author: mongoose.Types.ObjectId;
  body: string;
  createdAt?: Date;
}

const commentSchema = new mongoose.Schema<IComment>(
  {
    ticket: { type: mongoose.Schema.Types.ObjectId, ref: "Ticket", required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

commentSchema.index({ ticket: 1, createdAt: 1 });

export const Comment = mongoose.model<IComment>("Comment", commentSchema);
