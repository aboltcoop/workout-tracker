import path from "path";
import fs from "fs";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "../lib/db/schema";
import { eq } from "drizzle-orm";

interface SheetData {
  range: string;
  values: string[][];
}

type ParsedProgram = {
  programName: string;
  weeklySchedule: { day: string; muscleGroup: string }[];
  sections: {
    muscleGroup: string;
    exercises: {
      name: string;
      setsReps: string;
      intensity: string;
      tempo: string;
      coachNotes: string;
      weeklyWeights: (string | null)[];
    }[];
  }[];
};

/** Parser for Sept 2025 / May 2025 format (has "Muscle Group: X" headers) */
function parseNewFormat(tabData: SheetData, programName: string): ParsedProgram {
  const rows = tabData.values;
  const sections: ParsedProgram["sections"] = [];
  let currentSection: ParsedProgram["sections"][0] | null = null;
  const weeklySchedule: { day: string; muscleGroup: string }[] = [];

  const skipLabels = new Set([
    "Day", "Movement Key", "Intensity Key", "Weekly Split", "Movement:",
    "Muscle Group:", "BB", "DB", "DL", "SA", "SL", "CG", "WG", "EXT",
    "WU", "WRK", "BO", "DRP", "AMRAP", ""
  ]);

  for (const row of rows) {
    // Parse weekly schedule (col 0 = day, col 1 = muscle group)
    if (row[0] && !skipLabels.has(row[0]) && row[1] && row[1] !== "Rest" && row[1] !== "Barbell" && row[1] !== "Dumbbell" && row[1] !== "Deadlift" && row[1] !== "Single-arm" && row[1] !== "Single-leg" && row[1] !== "Close-grip" && row[1] !== "Wide-grip" && row[1] !== "Extension" && row[1] !== "Warmup" && row[1] !== "Working" && row[1] !== "Back-off" && row[1] !== "Drop Set" && row[1] !== "As many reps as possible") {
      weeklySchedule.push({ day: row[0], muscleGroup: row[1] });
    }

    // Detect muscle group section header
    if (row[3] && row[3].startsWith("Muscle Group:")) {
      const mg = row[3].replace("Muscle Group:", "").trim();
      currentSection = { muscleGroup: mg, exercises: [] };
      sections.push(currentSection);
      continue;
    }

    // Skip non-exercise rows
    if (!row[3] || row[3] === "Movement:" || !currentSection) continue;

    const name = row[3].trim();
    if (!name) continue;

    const weeklyWeights: (string | null)[] = [];
    for (let w = 7; w <= 12; w++) {
      weeklyWeights.push(row[w] || null);
    }

    currentSection.exercises.push({
      name,
      setsReps: row[4] || "",
      intensity: row[5] || "",
      tempo: row[6] || "",
      coachNotes: row[13] || "",
      weeklyWeights,
    });
  }

  return { programName, sections, weeklySchedule };
}

/** Parser for Dec 2024 / July 2024 format (muscle groups as "Push (Day 1)" style) */
function parseOldFormat(tabData: SheetData, programName: string): ParsedProgram {
  const rows = tabData.values;
  const sections: ParsedProgram["sections"] = [];
  let currentSection: ParsedProgram["sections"][0] | null = null;
  const weeklySchedule: { day: string; muscleGroup: string }[] = [];

  // Pattern: "Push (Day 1)", "Pull (Day 2)", "Legs (Day 3)", "Shoulders + Arms (Day 4)"
  const muscleGroupPattern = /^(Push|Pull|Legs|Shoulders|Arms|Upper|Lower|Full Body)/i;

  for (const row of rows) {
    if (!row[0]) continue;

    const cell = row[0].trim();
    
    // Check if it's a muscle group header (has "(Day X)" or matches pattern)
    if (muscleGroupPattern.test(cell) && (row[1] === "Set 1" || row[1] === "Set 2" || row.length < 3)) {
      // Extract clean muscle group name
      let mg = cell.replace(/\s*\(Day \d+\)/i, "").replace(/\s*\(Monday\)/i, "").replace(/\s*\(Tuesday\)/i, "").replace(/\s*\(Wednesday\)/i, "").replace(/\s*\(Thursday\)/i, "").replace(/\s*\(Friday\)/i, "").replace(/\s*\(Saturday\)/i, "").replace(/\s*\(Sunday\)/i, "").trim();
      
      // Normalize to our standard names
      if (mg.toLowerCase().includes("push")) mg = "Push";
      else if (mg.toLowerCase().includes("pull")) mg = "Pull";
      else if (mg.toLowerCase().includes("leg")) mg = "Legs";
      else if (mg.toLowerCase().includes("shoulder") || mg.toLowerCase().includes("arm")) mg = "Push 2";
      
      currentSection = { muscleGroup: mg, exercises: [] };
      sections.push(currentSection);
      continue;
    }

    // Skip non-exercise rows
    if (!currentSection || !cell || cell === "Name:" || row[1] === "Set 1") continue;

    // It's an exercise row — col 0 = name, cols 1-5 = set data (may be "reps x weight")
    const name = cell;
    const sets: string[] = [];
    for (let s = 1; s <= 5; s++) {
      if (row[s] && row[s].trim() && row[s] !== "") {
        sets.push(row[s].trim());
      }
    }

    // Notes in col 7
    const coachNotes = row[7] || "";

    // Parse set data to extract weights where possible
    const weeklyWeights: (string | null)[] = [];
    for (const set of sets) {
      // Format: "reps x weight" or "AMRAP - weight"
      const match = set.match(/[\d.]+ ?x ?([\d.]+)/);
      const amrapMatch = set.match(/AMRAP - ?([\d.]+)/);
      if (match) weeklyWeights.push(match[1]);
      else if (amrapMatch) weeklyWeights.push(amrapMatch[1]);
      else weeklyWeights.push(set || null);
    }
    // Pad to 6
    while (weeklyWeights.length < 6) weeklyWeights.push(null);

    currentSection.exercises.push({
      name,
      setsReps: `${sets.length > 0 ? sets.length : ""}x`,
      intensity: "",
      tempo: "",
      coachNotes,
      weeklyWeights: weeklyWeights.slice(0, 6),
    });
  }

  return { programName, sections, weeklySchedule };
}

function detectFormat(tabData: SheetData): "new" | "old" {
  const rows = tabData.values.slice(0, 5);
  for (const row of rows) {
    if (row.some(cell => cell && cell.startsWith("Muscle Group:"))) return "new";
    if (row.some(cell => cell && /^(Push|Pull|Legs).*(Day|Monday|Tuesday)/i.test(cell))) return "old";
  }
  return "old";
}

export async function runSeed(db: ReturnType<typeof drizzle>) {
  const dataDir = path.join(process.cwd(), "data");

  const sheetFiles = [
    { file: "sept2025.json", name: "Sept 2025 (Str/Pwr)" },
    { file: "may2025.json", name: "May 2025" },
    { file: "dec2024.json", name: "Dec 2024" },
    { file: "july2024.json", name: "July 2024" },
  ];

  for (const { file, name } of sheetFiles) {
    const filePath = path.join(dataDir, file);
    if (!fs.existsSync(filePath)) {
      console.warn(`Sheet file not found: ${filePath}`);
      continue;
    }

    const rawData: SheetData = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    const fmt = detectFormat(rawData);
    const parsed = fmt === "new" ? parseNewFormat(rawData, name) : parseOldFormat(rawData, name);

    const splitStructure: Record<string, string> = {};
    for (const { day, muscleGroup } of parsed.weeklySchedule) {
      splitStructure[day] = muscleGroup;
    }

    // Insert or update program
    const existingPrograms = await db.select().from(schema.programs).where(eq(schema.programs.name, name));
    let programId: number;

    if (existingPrograms.length) {
      programId = existingPrograms[0].id;
      await db.update(schema.programs).set({ splitStructure: JSON.stringify(splitStructure) }).where(eq(schema.programs.id, programId));
    } else {
      const prog = await db.insert(schema.programs).values({ name, splitStructure: JSON.stringify(splitStructure) }).returning();
      programId = prog[0].id;
    }

    // Insert exercises and link to program
    for (const section of parsed.sections) {
      let orderIndex = 0;
      for (const ex of section.exercises) {
        if (!ex.name || ex.name.length < 2) continue;

        let exerciseId: number;
        const existing = await db.select().from(schema.exercises).where(eq(schema.exercises.name, ex.name));

        if (existing.length) {
          exerciseId = existing[0].id;
          await db.update(schema.exercises).set({
            muscleGroup: section.muscleGroup,
            defaultSetsReps: ex.setsReps || existing[0].defaultSetsReps,
            defaultIntensity: ex.intensity || existing[0].defaultIntensity,
            tempo: ex.tempo || existing[0].tempo,
            notes: ex.coachNotes || existing[0].notes,
          }).where(eq(schema.exercises.id, exerciseId));
        } else {
          const inserted = await db.insert(schema.exercises).values({
            name: ex.name,
            muscleGroup: section.muscleGroup,
            defaultSetsReps: ex.setsReps,
            defaultIntensity: ex.intensity,
            tempo: ex.tempo,
            notes: ex.coachNotes,
          }).returning();
          exerciseId = inserted[0].id;
        }

        // Link to program if not already linked
        const existingPE = await db.select().from(schema.programExercises)
          .where(eq(schema.programExercises.programId, programId));
        const alreadyLinked = existingPE.find(pe => pe.exerciseId === exerciseId);
        if (!alreadyLinked) {
          await db.insert(schema.programExercises).values({
            programId, exerciseId, muscleGroup: section.muscleGroup,
            orderIndex: orderIndex, setsReps: ex.setsReps,
            intensity: ex.intensity, tempo: ex.tempo, coachNotes: ex.coachNotes,
          });
        }
        orderIndex++;

        // Insert historical weights
        for (let w = 0; w < ex.weeklyWeights.length; w++) {
          const weight = ex.weeklyWeights[w];
          if (!weight) continue;

          const existingHW = await db.select().from(schema.historicalWeights)
            .where(eq(schema.historicalWeights.exerciseId, exerciseId));
          const alreadyHW = existingHW.find(hw => hw.weekNumber === w + 1 && hw.programId === programId);
          if (!alreadyHW) {
            await db.insert(schema.historicalWeights).values({
              exerciseId, programId, weekNumber: w + 1, weight, programName: name,
            });
          }
        }
      }
    }

    console.log(`✅ Seeded: ${name} — ${parsed.sections.length} muscle groups, ${parsed.sections.reduce((a, s) => a + s.exercises.length, 0)} exercises`);
  }

  console.log("🎉 Seed complete!");
}

// Run directly if called as script
async function main() {
  const DB_PATH = path.join(process.cwd(), "workout.db");
  
  // Remove old DB to reseed cleanly
  if (fs.existsSync(DB_PATH)) {
    fs.unlinkSync(DB_PATH);
    console.log("🗑️  Cleared old database");
  }

  const sqlite = new Database(DB_PATH);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS programs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      split_structure TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS exercises (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      muscle_group TEXT,
      default_sets_reps TEXT,
      default_intensity TEXT,
      tempo TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS program_exercises (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
      exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
      muscle_group TEXT NOT NULL,
      order_index INTEGER DEFAULT 0,
      sets_reps TEXT,
      intensity TEXT,
      tempo TEXT,
      coach_notes TEXT
    );
    CREATE TABLE IF NOT EXISTS workouts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      program_id INTEGER REFERENCES programs(id),
      muscle_group TEXT NOT NULL,
      notes TEXT,
      duration_minutes INTEGER,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS workout_sets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
      exercise_id INTEGER NOT NULL REFERENCES exercises(id),
      set_number INTEGER NOT NULL,
      weight REAL,
      reps INTEGER,
      set_type TEXT DEFAULT 'working',
      rpe REAL,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS historical_weights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exercise_id INTEGER NOT NULL REFERENCES exercises(id),
      program_id INTEGER REFERENCES programs(id),
      week_number INTEGER NOT NULL,
      weight TEXT,
      program_name TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  const db = drizzle(sqlite, { schema });
  await runSeed(db);
  sqlite.close();
}

main().catch(console.error);
