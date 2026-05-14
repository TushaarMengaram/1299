import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiJson, ApiError } from "../lib/api";
import type { Ticket } from "../types";

export function NewTicketPage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("software");
  const [priority, setPriority] = useState("normal");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const ticket = await apiJson<Ticket>("/tickets", {
        method: "POST",
        body: JSON.stringify({ title, description, category, priority }),
      });
      navigate(`/tickets/${ticket.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create ticket");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack" style={{ maxWidth: 720 }}>
      <h1 style={{ margin: 0 }}>New ticket</h1>
      <form className="card stack" onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="title">Title</label>
          <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required />
        </div>
        <div className="field">
          <label htmlFor="description">Description</label>
          <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={8000} required />
        </div>
        <div className="row">
          <div className="field" style={{ minWidth: 200 }}>
            <label htmlFor="category">Category</label>
            <select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="hardware">hardware</option>
              <option value="software">software</option>
              <option value="access">access</option>
              <option value="network">network</option>
              <option value="other">other</option>
            </select>
          </div>
          <div className="field" style={{ minWidth: 200 }}>
            <label htmlFor="priority">Priority</label>
            <select id="priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="low">low</option>
              <option value="normal">normal</option>
              <option value="high">high</option>
            </select>
          </div>
        </div>
        {error && <div className="error">{error}</div>}
        <div className="row">
          <button className="btn primary" type="submit" disabled={busy}>
            {busy ? "Creating…" : "Create ticket"}
          </button>
          <button type="button" className="btn" onClick={() => navigate(-1)} disabled={busy}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
