export type UserRef = {
  id: string;
  email: string;
  role: string;
};

export type Ticket = {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  requester: UserRef | null;
  assignee: UserRef | null;
  createdAt?: string;
  updatedAt?: string;
};

export type TicketListResponse = {
  items: Ticket[];
  page: number;
  pageSize: number;
  total: number;
};

export type Comment = {
  id: string;
  body: string;
  createdAt?: string;
  author: UserRef | null;
};
