import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// Programs — e.g., "Sept 2025 Str/Pwr"
export const programs = sqliteTable("programs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  splitStructure: text("split_structure"), // JSON: {Monday: "Push", Tuesday: "Legs", ...}
  notes: text("notes"),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
});

// Exercises — movements with defaults
export const exercises = sqliteTable("exercises", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  muscleGroup: text("muscle_group"), // Push, Legs, Push 2, Pull
  defaultSetsReps: text("default_sets_reps"), // e.g. "4x5, 1x15"
  defaultIntensity: text("default_intensity"), // e.g. "2 WU, 2 WRK, 1 BO"
  tempo: text("tempo"), // e.g. "3,2,0,1"
  notes: text("notes"),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
});

// Program Exercises — exercises belonging to a program
export const programExercises = sqliteTable("program_exercises", {
  id: integer("id").primaryKey({ autoIncrement: true }),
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
export const workouts = sqliteTable("workouts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull(), // ISO date string
  programId: integer("program_id").references(() => programs.id),
  muscleGroup: text("muscle_group").notNull(), // Push, Legs, Push 2, Pull
  notes: text("notes"),
  durationMinutes: integer("duration_minutes"),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
});

// Workout Sets — individual sets within a workout
export const workoutSets = sqliteTable("workout_sets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  workoutId: integer("workout_id").notNull().references(() => workouts.id, { onDelete: "cascade" }),
  exerciseId: integer("exercise_id").notNull().references(() => exercises.id),
  setNumber: integer("set_number").notNull(),
  weight: real("weight"), // in lbs
  reps: integer("reps"),
  setType: text("set_type").default("working"), // warmup | working | backoff | drop | amrap
  rpe: real("rpe"), // Rate of Perceived Exertion
  notes: text("notes"),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
});

// Historical weights from Google Sheets (for seeding / import)
export const historicalWeights = sqliteTable("historical_weights", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  exerciseId: integer("exercise_id").notNull().references(() => exercises.id),
  programId: integer("program_id").references(() => programs.id),
  weekNumber: integer("week_number").notNull(), // 1-6 from the sheet
  weight: text("weight"), // raw string as entered (may include notes like "225 dec")
  programName: text("program_name"), // source program name
  createdAt: text("created_at").default(sql`(datetime('now'))`),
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
