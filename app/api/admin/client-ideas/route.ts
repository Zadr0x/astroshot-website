import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireTeamAccount } from "@/lib/admin-auth";
import { getAccessConfig, getSupabaseServiceClient } from "@/lib/access-control";
import { cleanIdeaItem, readClientProjectWorkspace, saveClientProjectWorkspace, CLIENT_PROJECT_WORK_SERVICE } from "@/lib/client-project-work";

export async function POST(request: Request) {
  const { response } = await requireTeamAccount(request, "canAddArmsIdeas");
  if (response) return response;

  const input: unknown = await request.json().catch(() => null);
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return NextResponse.json({ error: "Invalid idea." }, { status: 400 });
  }
  const data = input as Record<string, unknown>;
  const title = typeof data.title === "string" ? data.title.trim() : "";
  const description = typeof data.description === "string" ? data.description.trim() : "";
  const referenceUrl = typeof data.referenceUrl === "string" ? data.referenceUrl.trim() : "";
  const reference = referenceUrl ? (() => { try { return new URL(referenceUrl); } catch { return null; } })() : null;
  if (!title || title.length > 160 || !description || description.length > 4000 || referenceUrl.length > 1000 || (referenceUrl && reference?.protocol !== "https:")) {
    return NextResponse.json({ error: "Enter a title and description. Optional reference links must use HTTPS." }, { status: 400 });
  }

  try {
    const { clients } = await getAccessConfig();
    const client = clients.find((entry) => entry.active && entry.username === "armscenter");
    if (!client) return NextResponse.json({ error: "Arms Center is unavailable." }, { status: 404 });
    const current = await readClientProjectWorkspace(client.username, client.clientName);
    const idea = cleanIdeaItem({ id: `idea-${randomUUID()}`, title, description, referenceUrl, status: "draft" }, current.workspace.ideaProposal.items.length);
    // Append only. Never accept a client username, decision, status, or workspace object from this form.
    if (!current.id) {
      const fresh = current.workspace;
      fresh.ideaProposal.items = [idea];
      await saveClientProjectWorkspace(fresh);
    } else {
      if (typeof current.sourceMessage !== "string") throw new Error("Unreadable workspace");
      const existing = JSON.parse(current.sourceMessage);
      const proposal = existing.ideaProposal ?? {};
      if (proposal.items !== undefined && !Array.isArray(proposal.items)) throw new Error("Unreadable ideas");
      existing.ideaProposal = { ...proposal, items: [...(proposal.items ?? []), idea] };
      existing.updatedAt = new Date().toISOString();
      const { data: updated, error } = await getSupabaseServiceClient().from("contact_submissions")
        .update({ message: JSON.stringify(existing) }).eq("id", current.id)
        .eq("service", CLIENT_PROJECT_WORK_SERVICE).eq("message", current.sourceMessage).select("id");
      if (error) throw error;
      if (!updated?.length) return NextResponse.json({ error: "The workspace changed. Try saving again." }, { status: 409 });
    }
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not save the idea. Please try again." }, { status: 500 });
  }
}
