import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { requireAuth, requireIt } from "../middleware/auth.js";
import { Ticket, ticketCategories, ticketPriorities, ticketStatuses } from "../models/Ticket.js";
import { Comment } from "../models/Comment.js";
import { User } from "../models/User.js";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const createTicketBody = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(8000),
  category: z.enum(ticketCategories),
  priority: z.enum(ticketPriorities).optional().default("normal"),
});

const listQuery = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(10),
  q: z.string().max(200).optional(),
  status: z.enum(ticketStatuses).optional(),
  category: z.enum(ticketCategories).optional(),
  assigneeId: z.string().optional(),
});

const patchTicketBody = z.object({
  status: z.enum(ticketStatuses).optional(),
  assigneeId: z.union([z.string(), z.null()]).optional(),
});

const commentBody = z.object({
  body: z.string().min(1).max(4000),
});

export const ticketsRouter = Router();

ticketsRouter.use(requireAuth);

ticketsRouter.post("/", async (req, res) => {
  const parsed = createTicketBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ error: { message: "Validation failed", details: parsed.error.flatten() } });
    return;
  }
  const { title, description, category, priority } = parsed.data;
  const ticket = await Ticket.create({
    title,
    description,
    category,
    priority,
    status: "open",
    requester: req.auth!.id,
    assignee: null,
  });
  const populated = await Ticket.findById(ticket._id)
    .populate("requester", "email role")
    .populate("assignee", "email role")
    .lean();
  res.status(201).json(serializeTicket(populated!));
});

ticketsRouter.get("/", async (req, res) => {
  const parsed = listQuery.safeParse(req.query);
  if (!parsed.success) {
    res.status(422).json({ error: { message: "Validation failed", details: parsed.error.flatten() } });
    return;
  }
  const { page, pageSize, q, status, category, assigneeId } = parsed.data;

  const filter: Record<string, unknown> = {};
  if (req.auth!.role === "employee") {
    filter.requester = new mongoose.Types.ObjectId(req.auth!.id);
  }
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (req.auth!.role === "it" && assigneeId) {
    if (!mongoose.Types.ObjectId.isValid(assigneeId)) {
      res.status(422).json({ error: { message: "Invalid assigneeId" } });
      return;
    }
    filter.assignee = new mongoose.Types.ObjectId(assigneeId);
  }
  if (q?.trim()) {
    const safe = escapeRegex(q.trim());
    filter.$or = [{ title: new RegExp(safe, "i") }, { description: new RegExp(safe, "i") }];
  }

  const skip = (page - 1) * pageSize;
  const [items, total] = await Promise.all([
    Ticket.find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .populate("requester", "email role")
      .populate("assignee", "email role")
      .lean(),
    Ticket.countDocuments(filter),
  ]);

  res.json({
    items: items.map((t) => serializeTicket(t)),
    page,
    pageSize,
    total,
  });
});

ticketsRouter.get("/:id", async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(404).json({ error: { message: "Ticket not found" } });
    return;
  }
  const ticket = await Ticket.findById(id)
    .populate("requester", "email role")
    .populate("assignee", "email role")
    .lean();
  if (!ticket) {
    res.status(404).json({ error: { message: "Ticket not found" } });
    return;
  }
  const requesterId = String(ticket.requester._id);
  if (req.auth!.role === "employee" && requesterId !== req.auth!.id) {
    res.status(403).json({ error: { message: "Forbidden" } });
    return;
  }
  res.json(serializeTicket(ticket));
});

ticketsRouter.patch("/:id", requireIt, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(404).json({ error: { message: "Ticket not found" } });
    return;
  }
  const parsed = patchTicketBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ error: { message: "Validation failed", details: parsed.error.flatten() } });
    return;
  }
  const { status, assigneeId } = parsed.data;
  if (status === undefined && assigneeId === undefined) {
    res.status(422).json({ error: { message: "No fields to update" } });
    return;
  }
  const ticket = await Ticket.findById(id);
  if (!ticket) {
    res.status(404).json({ error: { message: "Ticket not found" } });
    return;
  }
  if (status !== undefined) {
    ticket.status = status;
  }
  if (assigneeId !== undefined) {
    if (assigneeId === null) {
      ticket.assignee = null;
    } else {
      if (!mongoose.Types.ObjectId.isValid(assigneeId)) {
        res.status(422).json({ error: { message: "Invalid assigneeId" } });
        return;
      }
      const assignee = await User.findById(assigneeId);
      if (!assignee || assignee.role !== "it") {
        res.status(422).json({ error: { message: "Assignee must be an IT user" } });
        return;
      }
      ticket.assignee = assignee._id;
    }
  }
  await ticket.save();
  const populated = await Ticket.findById(ticket._id)
    .populate("requester", "email role")
    .populate("assignee", "email role")
    .lean();
  res.json(serializeTicket(populated!));
});

ticketsRouter.get("/:id/comments", async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(404).json({ error: { message: "Ticket not found" } });
    return;
  }
  const ticket = await Ticket.findById(id).lean();
  if (!ticket) {
    res.status(404).json({ error: { message: "Ticket not found" } });
    return;
  }
  const requesterId = String(ticket.requester);
  if (req.auth!.role === "employee" && requesterId !== req.auth!.id) {
    res.status(403).json({ error: { message: "Forbidden" } });
    return;
  }
  const comments = await Comment.find({ ticket: ticket._id })
    .sort({ createdAt: 1 })
    .populate("author", "email role")
    .lean();
  res.json({
    items: comments.map((c) => ({
      id: String(c._id),
      body: c.body,
      createdAt: c.createdAt,
      author: serializeUserRef(c.author as unknown as PopulatedUser),
    })),
  });
});

ticketsRouter.post("/:id/comments", async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(404).json({ error: { message: "Ticket not found" } });
    return;
  }
  const parsed = commentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ error: { message: "Validation failed", details: parsed.error.flatten() } });
    return;
  }
  const ticket = await Ticket.findById(id);
  if (!ticket) {
    res.status(404).json({ error: { message: "Ticket not found" } });
    return;
  }
  const requesterId = String(ticket.requester);
  if (req.auth!.role === "employee" && requesterId !== req.auth!.id) {
    res.status(403).json({ error: { message: "Forbidden" } });
    return;
  }
  const comment = await Comment.create({
    ticket: ticket._id,
    author: req.auth!.id,
    body: parsed.data.body,
  });
  const populated = await Comment.findById(comment._id).populate("author", "email role").lean();
  res.status(201).json({
    id: String(populated!._id),
    body: populated!.body,
    createdAt: populated!.createdAt,
    author: serializeUserRef(populated!.author as unknown as PopulatedUser),
  });
});

type PopulatedUser = { _id: mongoose.Types.ObjectId; email: string; role: string };

function serializeUserRef(user: PopulatedUser | null | undefined) {
  if (!user || !user._id) return null;
  return { id: String(user._id), email: user.email, role: user.role };
}

function serializeTicket(ticket: {
  _id: mongoose.Types.ObjectId;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  createdAt?: Date;
  updatedAt?: Date;
  requester: PopulatedUser | mongoose.Types.ObjectId;
  assignee?: PopulatedUser | mongoose.Types.ObjectId | null;
}) {
  const requester = ticket.requester as PopulatedUser;
  const assignee = ticket.assignee as PopulatedUser | null | undefined;
  return {
    id: String(ticket._id),
    title: ticket.title,
    description: ticket.description,
    category: ticket.category,
    priority: ticket.priority,
    status: ticket.status,
    requester: serializeUserRef(requester),
    assignee: serializeUserRef(assignee),
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
  };
}
