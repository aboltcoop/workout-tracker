import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { runSeed } from "@/scripts/seed-lib";

export async function POST() {
  try {
    const db = getDb();
    const result = await runSeed(db);
    return NextResponse.json({ ok: true, message: "Database seeded successfully", ...result });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
