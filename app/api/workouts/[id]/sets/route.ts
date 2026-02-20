import { NextRequest, NextResponse } from "next/server";
import { getDb, schema } from "@/lib/db";
import { eq, and } from "drizzle-orm";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const db = getDb();
    const { id } = await params;

    const sets = await db
      .select({
        id: schema.workoutSets.id,
        workoutId: schema.workoutSets.workoutId,
        exerciseId: schema.workoutSets.exerciseId,
        setNumber: schema.workoutSets.setNumber,
        weight: schema.workoutSets.weight,
        reps: schema.workoutSets.reps,
        setType: schema.workoutSets.setType,
        rpe: schema.workoutSets.rpe,
        notes: schema.workoutSets.notes,
        exerciseName: schema.exercises.name,
        muscleGroup: schema.exercises.muscleGroup,
      })
      .from(schema.workoutSets)
      .leftJoin(schema.exercises, eq(schema.workoutSets.exerciseId, schema.exercises.id))
      .where(eq(schema.workoutSets.workoutId, parseInt(id)));

    return NextResponse.json(sets);
  } catch (err) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const db = getDb();
    const { id } = await params;
    const body = await req.json();

    // Support bulk insert (array) or single set
    const toInsert = Array.isArray(body)
      ? body.map((s) => ({ ...s, workoutId: parseInt(id) }))
      : [{ ...body, workoutId: parseInt(id) }];

    const result = await db.insert(schema.workoutSets).values(toInsert).returning();
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to save sets" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const db = getDb();
    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const exerciseId = searchParams.get("exerciseId");

    if (exerciseId) {
      await db.delete(schema.workoutSets).where(
        and(
          eq(schema.workoutSets.workoutId, parseInt(id)),
          eq(schema.workoutSets.exerciseId, parseInt(exerciseId))
        )
      );
    } else {
      await db.delete(schema.workoutSets).where(eq(schema.workoutSets.workoutId, parseInt(id)));
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
