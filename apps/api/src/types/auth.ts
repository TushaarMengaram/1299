export type UserRole = "employee" | "it";

export interface AuthUser {
  id: string;
  role: UserRole;
}
