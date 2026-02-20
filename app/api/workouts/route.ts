import { NextRequest, NextResponse } from "next/server";
import { getDb, schema } from "@/lib/db";
import { eq, desc, like, and } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const db = getDb();
    const { searchParams } = new URL(req.url);
    const muscleGroup = searchParams.get("muscleGroup");
    const date = searchParams.get("date");
    const limit = parseInt(searchParams.get("limit") || "50");

    const conditions = [];
    if (muscleGroup) conditions.push(eq(schema.workouts.muscleGroup, muscleGroup));
    if (date) conditions.push(eq(schema.workouts.date, date));

    const results = conditions.length
      ? await db.select().from(schema.workouts).where(and(...conditions)).orderBy(desc(schema.workouts.date)).limit(limit)
      : await db.select().from(schema.workouts).orderBy(desc(schema.workouts.date)).limit(limit);

    return NextResponse.json(results);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to fetch workouts" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const db = getDb();
    const body = await req.json();
    const result = await db.insert(schema.workouts).values(body).returning();
    return NextResponse.json(result[0], { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to create workout" }, { status: 500 });
  }
}
