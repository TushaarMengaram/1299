import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiJson } from "../lib/api";
import type { TicketListResponse } from "../types";

type ItStaffResponse = { items: { id: string; email: string; role: string }[] };

export function ItTicketsPage() {
  const [data, setData] = useState<TicketListResponse | null>(null);
  const [staff, setStaff] = useState<ItStaffResponse["items"]>([]);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [assigneeId, setAssigneeId] = useState("");

  useEffect(() => {
    void apiJson<ItStaffResponse>("/users/it-staff")
      .then((r) => setStaff(r.items))
      .catch(() => setStaff([]));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("pageSize", "10");
    if (q.trim()) params.set("q", q.trim());
    if (status) params.set("status", status);
    if (category) params.set("category", category);
    if (assigneeId) params.set("assigneeId", assigneeId);
    let cancelled = false;
    setError(null);
    apiJson<TicketListResponse>(`/tickets?${params.toString()}`)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load tickets");
      });
    return () => {
      cancelled = true;
    };
  }, [page, q, status, category, assigneeId]);

  return (
    <div className="stack">
      <h1 style={{ margin: 0 }}>IT queue (all tickets)</h1>

      <div className="card stack">
        <div className="row" style={{ alignItems: "flex-end", flexWrap: "wrap" }}>
          <div className="field" style={{ flex: 1, minWidth: 200 }}>
            <label htmlFor="q">Search</label>
            <input id="q" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Title or description" />
          </div>
          <div className="field" style={{ minWidth: 140 }}>
            <label htmlFor="status">Status</label>
            <select id="status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">Any</option>
              <option value="open">open</option>
              <option value="in_progress">in_progress</option>
              <option value="resolved">resolved</option>
            </select>
          </div>
          <div className="field" style={{ minWidth: 140 }}>
            <label htmlFor="category">Category</label>
            <select id="category" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
              <option value="">Any</option>
              <option value="hardware">hardware</option>
              <option value="software">software</option>
              <option value="access">access</option>
              <option value="network">network</option>
              <option value="other">other</option>
            </select>
          </div>
          <div className="field" style={{ minWidth: 200 }}>
            <label htmlFor="assignee">Assignee</label>
            <select id="assignee" value={assigneeId} onChange={(e) => { setAssigneeId(e.target.value); setPage(1); }}>
              <option value="">Any</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.email}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {!data && !error && <div className="muted">Loading…</div>}

      {data && (
        <div className="card" style={{ overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Requester</th>
                <th>Assignee</th>
                <th>Status</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((t) => (
                <tr key={t.id}>
                  <td>
                    <Link to={`/tickets/${t.id}`}>{t.id.slice(-6)}</Link>
                  </td>
                  <td>{t.title}</td>
                  <td className="muted">{t.requester?.email ?? "—"}</td>
                  <td className="muted">{t.assignee?.email ?? "—"}</td>
                  <td>
                    <span className="pill">{t.status}</span>
                  </td>
                  <td className="muted">{t.updatedAt ? new Date(t.updatedAt).toLocaleString() : "—"}</td>
                </tr>
              ))}
              {data.items.length === 0 && (
                <tr>
                  <td colSpan={6} className="muted">
                    No tickets match filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <div className="row" style={{ justifyContent: "space-between", marginTop: "0.75rem" }}>
            <button type="button" className="btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </button>
            <span className="muted">
              Page {data.page} — {data.total} total
            </span>
            <button type="button" className="btn" disabled={page * data.pageSize >= data.total} onClick={() => setPage((p) => p + 1)}>
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
