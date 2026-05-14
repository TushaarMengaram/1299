import mongoose from "mongoose";

export const ticketCategories = ["hardware", "software", "access", "network", "other"] as const;
export const ticketPriorities = ["low", "normal", "high"] as const;
export const ticketStatuses = ["open", "in_progress", "resolved"] as const;

export type TicketCategory = (typeof ticketCategories)[number];
export type TicketPriority = (typeof ticketPriorities)[number];
export type TicketStatus = (typeof ticketStatuses)[number];

export interface ITicket {
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  requester: mongoose.Types.ObjectId;
  assignee?: mongoose.Types.ObjectId | null;
}

const ticketSchema = new mongoose.Schema<ITicket>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: ticketCategories },
    priority: { type: String, required: true, enum: ticketPriorities, default: "normal" },
    status: { type: String, required: true, enum: ticketStatuses, default: "open" },
    requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignee: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

ticketSchema.index({ updatedAt: -1 });
ticketSchema.index({ status: 1, updatedAt: -1 });
ticketSchema.index({ requester: 1, updatedAt: -1 });
ticketSchema.index({ assignee: 1, status: 1 });

export const Ticket = mongoose.model<ITicket>("Ticket", ticketSchema);
