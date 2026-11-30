import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({ error: "Use Client Projects to manage ideas." }, { status: 410 });
}
