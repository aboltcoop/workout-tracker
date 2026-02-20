CREATE TABLE "exercises" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"muscle_group" text,
	"default_sets_reps" text,
	"default_intensity" text,
	"tempo" text,
	"notes" text,
	"created_at" text DEFAULT (now() AT TIME ZONE 'UTC'),
	CONSTRAINT "exercises_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "historical_weights" (
	"id" serial PRIMARY KEY NOT NULL,
	"exercise_id" integer NOT NULL,
	"program_id" integer,
	"week_number" integer NOT NULL,
	"weight" text,
	"program_name" text,
	"created_at" text DEFAULT (now() AT TIME ZONE 'UTC')
);
--> statement-breakpoint
CREATE TABLE "program_exercises" (
	"id" serial PRIMARY KEY NOT NULL,
	"program_id" integer NOT NULL,
	"exercise_id" integer NOT NULL,
	"muscle_group" text NOT NULL,
	"order_index" integer DEFAULT 0,
	"sets_reps" text,
	"intensity" text,
	"tempo" text,
	"coach_notes" text
);
--> statement-breakpoint
CREATE TABLE "programs" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"split_structure" text,
	"notes" text,
	"created_at" text DEFAULT (now() AT TIME ZONE 'UTC')
);
--> statement-breakpoint
CREATE TABLE "workout_sets" (
	"id" serial PRIMARY KEY NOT NULL,
	"workout_id" integer NOT NULL,
	"exercise_id" integer NOT NULL,
	"set_number" integer NOT NULL,
	"weight" real,
	"reps" integer,
	"set_type" text DEFAULT 'working',
	"rpe" real,
	"notes" text,
	"created_at" text DEFAULT (now() AT TIME ZONE 'UTC')
);
--> statement-breakpoint
CREATE TABLE "workouts" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" text NOT NULL,
	"program_id" integer,
	"muscle_group" text NOT NULL,
	"notes" text,
	"duration_minutes" integer,
	"created_at" text DEFAULT (now() AT TIME ZONE 'UTC')
);
--> statement-breakpoint
ALTER TABLE "historical_weights" ADD CONSTRAINT "historical_weights_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "historical_weights" ADD CONSTRAINT "historical_weights_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_exercises" ADD CONSTRAINT "program_exercises_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_exercises" ADD CONSTRAINT "program_exercises_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_sets" ADD CONSTRAINT "workout_sets_workout_id_workouts_id_fk" FOREIGN KEY ("workout_id") REFERENCES "public"."workouts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_sets" ADD CONSTRAINT "workout_sets_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workouts" ADD CONSTRAINT "workouts_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE no action ON UPDATE no action;