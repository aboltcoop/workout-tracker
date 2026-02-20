import { NextRequest, NextResponse } from "next/server";
import { getDb, schema } from "@/lib/db";
import { eq, like, or } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const db = getDb();
    const { searchParams } = new URL(req.url);
    const muscleGroup = searchParams.get("muscleGroup");
    const search = searchParams.get("search");

    let query = db.select().from(schema.exercises);

    const results = await (muscleGroup
      ? db.select().from(schema.exercises).where(eq(schema.exercises.muscleGroup, muscleGroup))
      : search
      ? db.select().from(schema.exercises).where(like(schema.exercises.name, `%${search}%`))
      : db.select().from(schema.exercises));

    return NextResponse.json(results);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to fetch exercises" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const db = getDb();
    const body = await req.json();
    const result = await db.insert(schema.exercises).values(body).returning();
    return NextResponse.json(result[0], { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to create exercise" }, { status: 500 });
  }
}
