import { pgTable, text, integer, real, serial } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// Programs — e.g., "Sept 2025 Str/Pwr"
export const programs = pgTable("programs", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  splitStructure: text("split_structure"), // JSON: {Monday: "Push", Tuesday: "Legs", ...}
  notes: text("notes"),
  createdAt: text("created_at").default(sql`(now() AT TIME ZONE 'UTC')`),
});

// Exercises — movements with defaults
export const exercises = pgTable("exercises", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  muscleGroup: text("muscle_group"), // Push, Legs, Push 2, Pull
  defaultSetsReps: text("default_sets_reps"), // e.g. "4x5, 1x15"
  defaultIntensity: text("default_intensity"), // e.g. "2 WU, 2 WRK, 1 BO"
  tempo: text("tempo"), // e.g. "3,2,0,1"
  notes: text("notes"),
  createdAt: text("created_at").default(sql`(now() AT TIME ZONE 'UTC')`),
});

// Program Exercises — exercises belonging to a program
export const programExercises = pgTable("program_exercises", {
  id: serial("id").primaryKey(),
  programId: integer("program_id").notNull().references(() => programs.id, { onDelete: "cascade" }),
  exerciseId: integer("exercise_id").notNull().references(() => exercises.id, { onDelete: "cascade" }),
  muscleGroup: text("muscle_group").notNull(), // Push, Legs, Push 2, Pull
  orderIndex: integer("order_index").default(0),
  setsReps: text("sets_reps"),
  intensity: text("intensity"),
  tempo: text("tempo"),
  coachNotes: text("coach_notes"),
});

// Workouts — a single session
export const workouts = pgTable("workouts", {
  id: serial("id").primaryKey(),
  date: text("date").notNull(), // ISO date string
  programId: integer("program_id").references(() => programs.id),
  muscleGroup: text("muscle_group").notNull(), // Push, Legs, Push 2, Pull
  notes: text("notes"),
  durationMinutes: integer("duration_minutes"),
  createdAt: text("created_at").default(sql`(now() AT TIME ZONE 'UTC')`),
});

// Workout Sets — individual sets within a workout
export const workoutSets = pgTable("workout_sets", {
  id: serial("id").primaryKey(),
  workoutId: integer("workout_id").notNull().references(() => workouts.id, { onDelete: "cascade" }),
  exerciseId: integer("exercise_id").notNull().references(() => exercises.id),
  setNumber: integer("set_number").notNull(),
  weight: real("weight"), // in lbs
  reps: integer("reps"),
  setType: text("set_type").default("working"), // warmup | working | backoff | drop | amrap
  rpe: real("rpe"), // Rate of Perceived Exertion
  notes: text("notes"),
  createdAt: text("created_at").default(sql`(now() AT TIME ZONE 'UTC')`),
});

// Historical weights from Google Sheets (for seeding / import)
export const historicalWeights = pgTable("historical_weights", {
  id: serial("id").primaryKey(),
  exerciseId: integer("exercise_id").notNull().references(() => exercises.id),
  programId: integer("program_id").references(() => programs.id),
  weekNumber: integer("week_number").notNull(), // 1-6 from the sheet
  weight: text("weight"), // raw string as entered (may include notes like "225 dec")
  programName: text("program_name"), // source program name
  createdAt: text("created_at").default(sql`(now() AT TIME ZONE 'UTC')`),
});

export type Program = typeof programs.$inferSelect;
export type NewProgram = typeof programs.$inferInsert;
export type Exercise = typeof exercises.$inferSelect;
export type NewExercise = typeof exercises.$inferInsert;
export type ProgramExercise = typeof programExercises.$inferSelect;
export type NewProgramExercise = typeof programExercises.$inferInsert;
export type Workout = typeof workouts.$inferSelect;
export type NewWorkout = typeof workouts.$inferInsert;
export type WorkoutSet = typeof workoutSets.$inferSelect;
export type NewWorkoutSet = typeof workoutSets.$inferInsert;
export type HistoricalWeight = typeof historicalWeights.$inferSelect;
export type NewHistoricalWeight = typeof historicalWeights.$inferInsert;
