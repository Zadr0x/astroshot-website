"use client";

import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";

export default function ArmsCenterIdeasPage() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const field = "block w-full rounded-xl border border-white/15 bg-[#101010] p-3 text-white";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setMessage("Sign in again before saving."); return; }
      const fields = new FormData(form);
      const result = await fetch("/api/admin/client-ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ title: fields.get("title"), description: fields.get("description"), referenceUrl: fields.get("referenceUrl") }),
      });
      const data = await result.json().catch(() => null);
      if (!result.ok) { setMessage(data?.error ?? "Could not save the idea."); return; }
      form.reset();
      setMessage("Draft saved to Arms Center Ideas.");
    } catch {
      setMessage("Could not save the idea. Try again.");
    } finally { setBusy(false); }
  }

  return <main className="mx-auto max-w-3xl p-6 text-white lg:p-10">
    <p className="mb-2 text-sm font-semibold text-[#01f17c]">Client dashboard</p>
    <h1 className="mb-3 text-3xl font-black">Arms Center Ideas</h1>
    <p className="mb-6 text-white/75">Add a post idea to Arms Center’s workspace. Ideas are saved as drafts and aren’t published by this form.</p>
    <form onSubmit={submit} className="space-y-5">
      <label className="block">Title <input name="title" className={field} required maxLength={160} /></label>
      <label className="block">Description <textarea name="description" className={field} rows={6} required maxLength={4000} /></label>
      <label className="block">Reference link (optional) <input type="url" name="referenceUrl" className={field} maxLength={1000} /></label>
      <button disabled={busy} className="rounded-xl bg-[#01f17c] px-5 py-3 font-bold text-black disabled:opacity-50">{busy ? "Saving…" : "Save draft idea"}</button>
      <p role="status">{message}</p>
    </form>
  </main>;
}
