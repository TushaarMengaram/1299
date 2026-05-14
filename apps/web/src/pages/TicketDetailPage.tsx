import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { apiJson, ApiError } from "../lib/api";
import type { Comment, Ticket } from "../types";

type ItStaffResponse = { items: { id: string; email: string; role: string }[] };
type CommentsResponse = { items: Comment[] };

export function TicketDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [staff, setStaff] = useState<ItStaffResponse["items"]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [commentBody, setCommentBody] = useState("");
  const [status, setStatus] = useState("");
  const [assigneeId, setAssigneeId] = useState<string>("");

  const isIt = user?.role === "it";

  const reload = useCallback(async () => {
    if (!id) return;
    const [t, c] = await Promise.all([
      apiJson<Ticket>(`/tickets/${id}`),
      apiJson<CommentsResponse>(`/tickets/${id}/comments`),
    ]);
    setTicket(t);
    setComments(c.items);
    setStatus(t.status);
    setAssigneeId(t.assignee?.id ?? "");
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setError(null);
    setBusy(true);
    reload()
      .catch(() => {
        if (!cancelled) setError("Could not load ticket");
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, reload]);

  useEffect(() => {
    if (!id) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void reload().catch(() => {});
    }, 10_000);
    return () => window.clearInterval(interval);
  }, [id, reload]);

  useEffect(() => {
    if (!isIt) return;
    void apiJson<ItStaffResponse>("/users/it-staff")
      .then((r) => setStaff(r.items))
      .catch(() => setStaff([]));
  }, [isIt]);

  const canComment = useMemo(() => Boolean(user && ticket), [user, ticket]);

  async function onAddComment(e: FormEvent) {
    e.preventDefault();
    if (!id || !commentBody.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await apiJson(`/tickets/${id}/comments`, {
        method: "POST",
        body: JSON.stringify({ body: commentBody.trim() }),
      });
      setCommentBody("");
      await reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not add comment");
    } finally {
      setBusy(false);
    }
  }

  async function onSaveIt(e: FormEvent) {
    e.preventDefault();
    if (!id || !isIt) return;
    setBusy(true);
    setError(null);
    try {
      const body: Record<string, unknown> = {};
      if (status && status !== ticket?.status) body.status = status;
      const currentAssignee = ticket?.assignee?.id ?? "";
      const nextAssignee = assigneeId || "";
      if (nextAssignee !== currentAssignee) {
        body.assigneeId = assigneeId ? assigneeId : null;
      }
      if (Object.keys(body).length === 0) {
        setError("No changes to save");
        setBusy(false);
        return;
      }
      await apiJson<Ticket>(`/tickets/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      await reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update ticket");
    } finally {
      setBusy(false);
    }
  }

  if (!id) {
    return <div className="muted">Missing ticket id</div>;
  }

  return (
    <div className="stack" style={{ maxWidth: 900 }}>
      <div className="row">
        <Link to="/" className="muted">
          Back to list
        </Link>
        {isIt && (
          <Link to="/it/tickets" className="muted">
            IT queue
          </Link>
        )}
      </div>

      {error && <div className="error">{error}</div>}
      {!ticket && !error && <div className="muted">Loading…</div>}

      {ticket && (
        <>
          <div className="card stack">
            <div className="row" style={{ justifyContent: "space-between", gap: "1rem" }}>
              <h1 style={{ margin: 0 }}>{ticket.title}</h1>
              <span className="pill">{ticket.status}</span>
            </div>
            <div className="muted row">
              <span>#{ticket.id}</span>
              <span>category: {ticket.category}</span>
              <span>priority: {ticket.priority}</span>
              <span>requester: {ticket.requester?.email ?? "—"}</span>
              <span>assignee: {ticket.assignee?.email ?? "—"}</span>
            </div>
            <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{ticket.description}</p>
          </div>

          {isIt && (
            <form className="card stack" onSubmit={onSaveIt}>
              <h2 style={{ margin: 0, fontSize: "1.1rem" }}>IT actions</h2>
              <div className="row" style={{ alignItems: "flex-end", flexWrap: "wrap" }}>
                <div className="field" style={{ minWidth: 200 }}>
                  <label htmlFor="status">Status</label>
                  <select id="status" value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="open">open</option>
                    <option value="in_progress">in_progress</option>
                    <option value="resolved">resolved</option>
                  </select>
                </div>
                <div className="field" style={{ minWidth: 240 }}>
                  <label htmlFor="assignee">Assignee</label>
                  <select id="assignee" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                    <option value="">Unassigned</option>
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.email}
                      </option>
                    ))}
                  </select>
                </div>
                <button className="btn primary" type="submit" disabled={busy}>
                  Save changes
                </button>
              </div>
            </form>
          )}

          <div className="card stack">
            <div className="row" style={{ justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: "0.5rem" }}>
              <h2 style={{ margin: 0, fontSize: "1.1rem" }}>Conversation</h2>
              <span className="thread-hint">Updates every ~10s while this tab is visible</span>
            </div>
            <div className="comment-thread">
              {comments.length === 0 && <div className="muted">No messages yet — say hi below.</div>}
              {comments.map((c) => {
                const mine = Boolean(user?.id && c.author?.id === user.id);
                return (
                  <div key={c.id} className={"comment-row" + (mine ? " comment-row--me" : "")}>
                    <div className={"comment-bubble" + (mine ? " comment-bubble--me" : " comment-bubble--them")}>
                      <div className="comment-meta">
                        <span className="comment-author">{c.author?.email ?? "unknown"}</span>
                        <span className="comment-time">{c.createdAt ? new Date(c.createdAt).toLocaleString() : ""}</span>
                      </div>
                      <div className="comment-body">{c.body}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {canComment && (
              <form className="stack" onSubmit={onAddComment}>
                <div className="field">
                  <label htmlFor="comment">Add comment</label>
                  <textarea id="comment" value={commentBody} onChange={(e) => setCommentBody(e.target.value)} maxLength={4000} required />
                </div>
                <button className="btn primary" type="submit" disabled={busy || !commentBody.trim()}>
                  Post comment
                </button>
              </form>
            )}
          </div>
        </>
      )}
    </div>
  );
}
