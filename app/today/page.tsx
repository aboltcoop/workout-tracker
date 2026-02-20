"use client";

import { useState, useEffect, useRef } from "react";
import { format } from "date-fns";
import { Plus, Check, ChevronDown, Dumbbell, X, Trash2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";

type Exercise = {
  id: number;
  name: string;
  muscleGroup: string | null;
  defaultSetsReps: string | null;
  defaultIntensity: string | null;
  tempo: string | null;
  notes: string | null;
};

type SetEntry = {
  setNumber: number;
  weight: string;
  reps: string;
  setType: "warmup" | "working" | "backoff" | "drop" | "amrap";
};

type ExerciseLog = {
  exercise: Exercise;
  sets: SetEntry[];
};

const MUSCLE_GROUPS = ["Push", "Legs", "Push 2", "Pull"];

const SET_TYPE_LABELS: Record<string, string> = {
  warmup: "WU",
  working: "WRK",
  backoff: "BO",
  drop: "DRP",
  amrap: "AMRAP",
};

const SET_TYPE_COLORS: Record<string, string> = {
  warmup: "text-zinc-400 bg-zinc-800",
  working: "text-orange-400 bg-orange-950",
  backoff: "text-blue-400 bg-blue-950",
  drop: "text-purple-400 bg-purple-950",
  amrap: "text-green-400 bg-green-950",
};

export default function TodayPage() {
  const today = format(new Date(), "yyyy-MM-dd");
  const [selectedMuscleGroup, setSelectedMuscleGroup] = useState<string>("");
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [exerciseLogs, setExerciseLogs] = useState<ExerciseLog[]>([]);
  const [workoutId, setWorkoutId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [allExercises, setAllExercises] = useState<Exercise[]>([]);
  const [activeSetIndex, setActiveSetIndex] = useState<{ exIdx: number; setIdx: number } | null>(null);
  const [notes, setNotes] = useState("");

  // Load existing workout for today
  useEffect(() => {
    async function loadTodayWorkout() {
      if (!selectedMuscleGroup) return;
      const res = await fetch(`/api/workouts?date=${today}&muscleGroup=${encodeURIComponent(selectedMuscleGroup)}`);
      const data = await res.json();
      if (data.length > 0) {
        const wid = data[0].id;
        setWorkoutId(wid);
        setNotes(data[0].notes || "");
        // Load sets
        const setsRes = await fetch(`/api/workouts/${wid}/sets`);
        const setsData = await setsRes.json();
        // Group by exercise
        const grouped: Record<number, ExerciseLog> = {};
        for (const s of setsData) {
          if (!grouped[s.exerciseId]) {
            const ex = exercises.find(e => e.id === s.exerciseId) || allExercises.find(e => e.id === s.exerciseId);
            if (ex) {
              grouped[s.exerciseId] = { exercise: ex, sets: [] };
            }
          }
          if (grouped[s.exerciseId]) {
            grouped[s.exerciseId].sets.push({
              setNumber: s.setNumber,
              weight: s.weight?.toString() || "",
              reps: s.reps?.toString() || "",
              setType: s.setType as SetEntry["setType"],
            });
          }
        }
        setExerciseLogs(Object.values(grouped));
      }
    }
    loadTodayWorkout();
  }, [selectedMuscleGroup, today]);

  // Load exercises for selected muscle group
  useEffect(() => {
    if (!selectedMuscleGroup) return;
    fetch(`/api/exercises?muscleGroup=${encodeURIComponent(selectedMuscleGroup)}`)
      .then(r => r.json())
      .then(setExercises);
  }, [selectedMuscleGroup]);

  // Load all exercises for picker
  useEffect(() => {
    fetch("/api/exercises").then(r => r.json()).then(setAllExercises);
  }, []);

  function addExercise(ex: Exercise) {
    if (exerciseLogs.find(l => l.exercise.id === ex.id)) {
      setShowExercisePicker(false);
      return;
    }
    setExerciseLogs(prev => [...prev, {
      exercise: ex,
      sets: [{ setNumber: 1, weight: "", reps: "", setType: "working" }],
    }]);
    setShowExercisePicker(false);
    setPickerSearch("");
  }

  function removeExercise(exIdx: number) {
    setExerciseLogs(prev => prev.filter((_, i) => i !== exIdx));
  }

  function addSet(exIdx: number) {
    setExerciseLogs(prev => {
      const updated = [...prev];
      const ex = { ...updated[exIdx] };
      const lastSet = ex.sets[ex.sets.length - 1];
      ex.sets = [...ex.sets, {
        setNumber: ex.sets.length + 1,
        weight: lastSet?.weight || "",
        reps: lastSet?.reps || "",
        setType: "working",
      }];
      updated[exIdx] = ex;
      return updated;
    });
  }

  function removeSet(exIdx: number, setIdx: number) {
    setExerciseLogs(prev => {
      const updated = [...prev];
      const ex = { ...updated[exIdx] };
      ex.sets = ex.sets.filter((_, i) => i !== setIdx).map((s, i) => ({ ...s, setNumber: i + 1 }));
      updated[exIdx] = ex;
      return updated;
    });
  }

  function updateSet(exIdx: number, setIdx: number, field: keyof SetEntry, value: string) {
    setExerciseLogs(prev => {
      const updated = [...prev];
      const ex = { ...updated[exIdx] };
      const sets = [...ex.sets];
      sets[setIdx] = { ...sets[setIdx], [field]: value };
      ex.sets = sets;
      updated[exIdx] = ex;
      return updated;
    });
  }

  function cycleSetType(exIdx: number, setIdx: number) {
    const types: SetEntry["setType"][] = ["warmup", "working", "backoff", "drop", "amrap"];
    setExerciseLogs(prev => {
      const updated = [...prev];
      const ex = { ...updated[exIdx] };
      const sets = [...ex.sets];
      const current = sets[setIdx].setType;
      const nextIdx = (types.indexOf(current) + 1) % types.length;
      sets[setIdx] = { ...sets[setIdx], setType: types[nextIdx] };
      ex.sets = sets;
      updated[exIdx] = ex;
      return updated;
    });
  }

  async function saveWorkout() {
    if (!selectedMuscleGroup || exerciseLogs.length === 0) return;
    setSaving(true);

    try {
      let wid = workoutId;
      if (!wid) {
        const res = await fetch("/api/workouts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ date: today, muscleGroup: selectedMuscleGroup, notes }),
        });
        const workout = await res.json();
        wid = workout.id;
        setWorkoutId(wid);
      } else {
        await fetch(`/api/workouts/${wid}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ notes }),
        });
      }

      // Save all sets
      await fetch(`/api/workouts/${wid}/sets`, {
        method: "DELETE",
      });

      const allSets = exerciseLogs.flatMap(log =>
        log.sets
          .filter(s => s.weight || s.reps)
          .map(s => ({
            exerciseId: log.exercise.id,
            setNumber: s.setNumber,
            weight: s.weight ? parseFloat(s.weight) : null,
            reps: s.reps ? parseInt(s.reps) : null,
            setType: s.setType,
          }))
      );

      if (allSets.length > 0) {
        await fetch(`/api/workouts/${wid}/sets`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(allSets),
        });
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  const filteredExercises = allExercises.filter(e =>
    !pickerSearch || e.name.toLowerCase().includes(pickerSearch.toLowerCase())
  );

  return (
    <div className="flex flex-col min-h-dvh">
      <PageHeader
        title={format(new Date(), "EEEE, MMM d")}
        subtitle="Log your workout"
        action={
          exerciseLogs.length > 0 ? (
            <button
              onClick={saveWorkout}
              disabled={saving}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                saved
                  ? "bg-green-700 text-green-100"
                  : "bg-orange-500 text-white active:scale-95"
              }`}
            >
              {saved ? <><Check size={15} /> Saved</> : saving ? "Saving..." : "Save"}
            </button>
          ) : null
        }
      />

      <div className="flex-1 px-4 py-4 space-y-4">
        {/* Muscle Group Selector */}
        <div>
          <p className="text-xs text-zinc-500 uppercase tracking-wider mb-2 font-semibold">Muscle Group</p>
          <div className="grid grid-cols-2 gap-2">
            {MUSCLE_GROUPS.map(mg => (
              <button
                key={mg}
                onClick={() => {
                  setSelectedMuscleGroup(mg);
                  setExerciseLogs([]);
                  setWorkoutId(null);
                }}
                className={`py-3 rounded-xl text-sm font-semibold transition-all active:scale-95 ${
                  selectedMuscleGroup === mg
                    ? "bg-orange-500 text-white"
                    : "bg-zinc-800 text-zinc-300 border border-zinc-700"
                }`}
              >
                {mg}
              </button>
            ))}
          </div>
        </div>

        {selectedMuscleGroup && (
          <>
            {/* Suggested exercises from program */}
            {exercises.length > 0 && exerciseLogs.length === 0 && (
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider mb-2 font-semibold">
                  From your program
                </p>
                <div className="space-y-2">
                  {exercises.slice(0, 8).map(ex => (
                    <button
                      key={ex.id}
                      onClick={() => addExercise(ex)}
                      className="w-full flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl p-3.5 active:scale-[0.99] transition-all text-left"
                    >
                      <div>
                        <p className="text-sm font-medium text-zinc-100">{ex.name}</p>
                        {ex.defaultSetsReps && (
                          <p className="text-xs text-zinc-500 mt-0.5">{ex.defaultSetsReps} · {ex.defaultIntensity}</p>
                        )}
                      </div>
                      <Plus size={18} className="text-zinc-600 flex-shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Exercise logs */}
            {exerciseLogs.map((log, exIdx) => (
              <div key={log.exercise.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
                {/* Exercise header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-zinc-100 truncate">{log.exercise.name}</p>
                    {log.exercise.defaultSetsReps && (
                      <p className="text-xs text-zinc-500 mt-0.5">{log.exercise.defaultSetsReps}</p>
                    )}
                  </div>
                  <button
                    onClick={() => removeExercise(exIdx)}
                    className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-400 ml-2"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Sets */}
                <div className="divide-y divide-zinc-800">
                  {log.sets.map((set, setIdx) => (
                    <div key={setIdx} className="flex items-center gap-2 px-3 py-2.5">
                      {/* Set type badge */}
                      <button
                        onClick={() => cycleSetType(exIdx, setIdx)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold min-w-[40px] text-center ${SET_TYPE_COLORS[set.setType]}`}
                      >
                        {SET_TYPE_LABELS[set.setType]}
                      </button>

                      {/* Weight */}
                      <div className="flex-1">
                        <input
                          type="number"
                          inputMode="decimal"
                          placeholder="lbs"
                          value={set.weight}
                          onChange={e => updateSet(exIdx, setIdx, "weight", e.target.value)}
                          className="w-full bg-zinc-800 text-zinc-100 rounded-lg px-3 py-2 text-sm text-center focus:outline-none focus:ring-1 focus:ring-orange-500 placeholder:text-zinc-600"
                        />
                      </div>

                      {/* Reps */}
                      <div className="flex-1">
                        <input
                          type="number"
                          inputMode="numeric"
                          placeholder="reps"
                          value={set.reps}
                          onChange={e => updateSet(exIdx, setIdx, "reps", e.target.value)}
                          className="w-full bg-zinc-800 text-zinc-100 rounded-lg px-3 py-2 text-sm text-center focus:outline-none focus:ring-1 focus:ring-orange-500 placeholder:text-zinc-600"
                        />
                      </div>

                      {/* Remove set */}
                      <button
                        onClick={() => removeSet(exIdx, setIdx)}
                        className="p-1.5 text-zinc-700 hover:text-zinc-500"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add set */}
                <div className="px-4 py-2.5">
                  <button
                    onClick={() => addSet(exIdx)}
                    className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-zinc-500 hover:text-zinc-300 border border-dashed border-zinc-800 hover:border-zinc-600 transition-colors"
                  >
                    <Plus size={14} /> Add Set
                  </button>
                </div>

                {/* Coach notes */}
                {log.exercise.notes && (
                  <div className="px-4 pb-3">
                    <p className="text-xs text-zinc-500 bg-zinc-800/50 rounded-lg px-3 py-2 leading-relaxed">
                      📋 {log.exercise.notes}
                    </p>
                  </div>
                )}
              </div>
            ))}

            {/* Add exercise button */}
            <button
              onClick={() => setShowExercisePicker(true)}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-semibold text-orange-400 border border-dashed border-orange-900 hover:bg-orange-950/30 transition-colors"
            >
              <Plus size={18} /> Add Exercise
            </button>

            {/* Notes field */}
            {exerciseLogs.length > 0 && (
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider mb-2 font-semibold">Session Notes</p>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="How did it feel? Any PRs?"
                  rows={3}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-orange-500 resize-none"
                />
              </div>
            )}
          </>
        )}

        {!selectedMuscleGroup && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Dumbbell size={40} className="text-zinc-700 mb-3" />
            <p className="text-zinc-400 font-medium">Select a muscle group to start</p>
            <p className="text-zinc-600 text-sm mt-1">What are you training today?</p>
          </div>
        )}
      </div>

      {/* Exercise Picker Modal */}
      {showExercisePicker && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-end">
          <div className="bg-zinc-900 rounded-t-2xl w-full max-h-[80dvh] flex flex-col">
            <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-zinc-800">
              <h2 className="font-semibold text-zinc-100">Add Exercise</h2>
              <button onClick={() => { setShowExercisePicker(false); setPickerSearch(""); }} className="p-1.5 text-zinc-400">
                <X size={20} />
              </button>
            </div>
            <div className="px-4 py-3 border-b border-zinc-800">
              <input
                type="text"
                placeholder="Search exercises..."
                value={pickerSearch}
                onChange={e => setPickerSearch(e.target.value)}
                autoFocus
                className="w-full bg-zinc-800 text-zinc-100 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500 placeholder:text-zinc-600"
              />
            </div>
            <div className="overflow-y-auto flex-1">
              {filteredExercises.map(ex => (
                <button
                  key={ex.id}
                  onClick={() => addExercise(ex)}
                  className="w-full flex items-center justify-between px-4 py-3.5 border-b border-zinc-800 last:border-b-0 active:bg-zinc-800 transition-colors text-left"
                >
                  <div>
                    <p className="text-sm font-medium text-zinc-100">{ex.name}</p>
                    <p className="text-xs text-zinc-500 mt-0.5">{ex.muscleGroup}</p>
                  </div>
                  <Plus size={16} className="text-zinc-600 flex-shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
