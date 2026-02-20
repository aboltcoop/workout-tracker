import { NextRequest, NextResponse } from "next/server";
import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const db = getDb();
    const { id } = await params;
    const programId = parseInt(id);

    const program = await db.select().from(schema.programs).where(eq(schema.programs.id, programId));
    if (!program.length) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const exercises = await db
      .select({
        programExercise: schema.programExercises,
        exercise: schema.exercises,
      })
      .from(schema.programExercises)
      .leftJoin(schema.exercises, eq(schema.programExercises.exerciseId, schema.exercises.id))
      .where(eq(schema.programExercises.programId, programId))
      .orderBy(schema.programExercises.muscleGroup, schema.programExercises.orderIndex);

    return NextResponse.json({ program: program[0], exercises });
  } catch (err) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const db = getDb();
    const { id } = await params;
    const body = await req.json();
    const result = await db.update(schema.programs).set(body).where(eq(schema.programs.id, parseInt(id))).returning();
    return NextResponse.json(result[0]);
  } catch (err) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const db = getDb();
    const { id } = await params;
    await db.delete(schema.programs).where(eq(schema.programs.id, parseInt(id)));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
