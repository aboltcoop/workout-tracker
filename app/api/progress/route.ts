import { NextRequest, NextResponse } from "next/server";
import { getDb, schema } from "@/lib/db";
import { eq, and, desc, asc } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const db = getDb();
    const { searchParams } = new URL(req.url);
    const exerciseId = searchParams.get("exerciseId");
    const exerciseName = searchParams.get("exerciseName");

    if (!exerciseId && !exerciseName) {
      // Return summary: best weight per exercise from logged workouts
      const sets = await db
        .select({
          exerciseId: schema.workoutSets.exerciseId,
          exerciseName: schema.exercises.name,
          muscleGroup: schema.exercises.muscleGroup,
          maxWeight: schema.workoutSets.weight,
          date: schema.workouts.date,
        })
        .from(schema.workoutSets)
        .leftJoin(schema.exercises, eq(schema.workoutSets.exerciseId, schema.exercises.id))
        .leftJoin(schema.workouts, eq(schema.workoutSets.workoutId, schema.workouts.id))
        .where(eq(schema.workoutSets.setType, "working"))
        .orderBy(asc(schema.workouts.date));

      return NextResponse.json(sets);
    }

    // Get progression for a specific exercise
    let exId = exerciseId ? parseInt(exerciseId) : null;

    if (!exId && exerciseName) {
      const ex = await db.select().from(schema.exercises).where(eq(schema.exercises.name, exerciseName));
      if (ex.length) exId = ex[0].id;
    }

    if (!exId) return NextResponse.json([]);

    // Get all working sets for this exercise across all workouts, ordered by date
    const history = await db
      .select({
        date: schema.workouts.date,
        weight: schema.workoutSets.weight,
        reps: schema.workoutSets.reps,
        setType: schema.workoutSets.setType,
        setNumber: schema.workoutSets.setNumber,
      })
      .from(schema.workoutSets)
      .leftJoin(schema.workouts, eq(schema.workoutSets.workoutId, schema.workouts.id))
      .where(eq(schema.workoutSets.exerciseId, exId))
      .orderBy(asc(schema.workouts.date));

    // Also get historical weights from sheets
    const historical = await db
      .select()
      .from(schema.historicalWeights)
      .where(eq(schema.historicalWeights.exerciseId, exId))
      .orderBy(asc(schema.historicalWeights.weekNumber));

    return NextResponse.json({ history, historical });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to fetch progress" }, { status: 500 });
  }
}
