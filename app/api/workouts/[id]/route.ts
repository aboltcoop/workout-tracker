import { NextRequest, NextResponse } from "next/server";
import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const db = getDb();
    const { id } = await params;
    const workoutId = parseInt(id);

    const workout = await db.select().from(schema.workouts).where(eq(schema.workouts.id, workoutId));
    if (!workout.length) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const sets = await db
      .select({
        set: schema.workoutSets,
        exercise: schema.exercises,
      })
      .from(schema.workoutSets)
      .leftJoin(schema.exercises, eq(schema.workoutSets.exerciseId, schema.exercises.id))
      .where(eq(schema.workoutSets.workoutId, workoutId));

    return NextResponse.json({ workout: workout[0], sets });
  } catch (err) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const db = getDb();
    const { id } = await params;
    const body = await req.json();
    const result = await db.update(schema.workouts).set(body).where(eq(schema.workouts.id, parseInt(id))).returning();
    return NextResponse.json(result[0]);
  } catch (err) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const db = getDb();
    const { id } = await params;
    await db.delete(schema.workouts).where(eq(schema.workouts.id, parseInt(id)));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
