"use client";

import { useState, useEffect } from "react";
import { format, parseISO } from "date-fns";
import { Search, ChevronDown, ChevronUp, Dumbbell, Calendar, Filter } from "lucide-react";
import PageHeader from "@/components/PageHeader";

type Workout = {
  id: number;
  date: string;
  muscleGroup: string;
  notes: string | null;
  programId: number | null;
};

type WorkoutSet = {
  id: number;
  exerciseId: number;
  exerciseName: string | null;
  setNumber: number;
  weight: number | null;
  reps: number | null;
  setType: string;
};

type WorkoutWithSets = Workout & { sets: WorkoutSet[] };

const MUSCLE_GROUPS = ["", "Push", "Legs", "Push 2", "Pull"];

const MG_COLORS: Record<string, string> = {
  Push: "bg-orange-900/50 text-orange-400 border-orange-800/50",
  Legs: "bg-blue-900/50 text-blue-400 border-blue-800/50",
  "Push 2": "bg-purple-900/50 text-purple-400 border-purple-800/50",
  Pull: "bg-green-900/50 text-green-400 border-green-800/50",
};

export default function HistoryPage() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [expanded, setExpanded] = useState<Record<number, WorkoutWithSets>>({});
  const [search, setSearch] = useState("");
  const [filterMG, setFilterMG] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWorkouts();
  }, [filterMG]);

  async function loadWorkouts() {
    setLoading(true);
    const params = new URLSearchParams({ limit: "100" });
    if (filterMG) params.set("muscleGroup", filterMG);
    const res = await fetch(`/api/workouts?${params}`);
    const data = await res.json();
    setWorkouts(data);
    setLoading(false);
  }

  async function toggleExpand(workout: Workout) {
    if (expanded[workout.id]) {
      setExpanded(prev => {
        const next = { ...prev };
        delete next[workout.id];
        return next;
      });
      return;
    }

    const res = await fetch(`/api/workouts/${workout.id}/sets`);
    const sets = await res.json();
    setExpanded(prev => ({ ...prev, [workout.id]: { ...workout, sets } }));
  }

  const filteredWorkouts = workouts.filter(w => {
    if (!search) return true;
    return w.muscleGroup.toLowerCase().includes(search.toLowerCase()) ||
      w.date.includes(search);
  });

  // Group workouts by date
  const grouped: Record<string, Workout[]> = {};
  for (const w of filteredWorkouts) {
    if (!grouped[w.date]) grouped[w.date] = [];
    grouped[w.date].push(w);
  }

  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  return (
    <div>
      <PageHeader title="History" subtitle="Past workouts" />

      <div className="px-4 py-3 space-y-3 border-b border-zinc-800 sticky top-[73px] z-10 bg-zinc-950">
        {/* Search */}
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            placeholder="Search by date or muscle group..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500 placeholder:text-zinc-600"
          />
        </div>

        {/* Filter pills */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {MUSCLE_GROUPS.map(mg => (
            <button
              key={mg || "all"}
              onClick={() => setFilterMG(mg)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filterMG === mg
                  ? "bg-orange-500 text-white"
                  : "bg-zinc-800 text-zinc-400"
              }`}
            >
              {mg || "All"}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-6 h-6 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : sortedDates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Calendar size={40} className="text-zinc-700 mb-3" />
            <p className="text-zinc-400 font-medium">No workouts yet</p>
            <p className="text-zinc-600 text-sm mt-1">Start logging from the Today tab</p>
          </div>
        ) : (
          <div className="space-y-6">
            {sortedDates.map(date => (
              <div key={date}>
                <p className="text-xs text-zinc-500 uppercase tracking-wider font-semibold mb-2">
                  {format(parseISO(date), "EEEE, MMMM d, yyyy")}
                </p>
                <div className="space-y-2">
                  {grouped[date].map(workout => {
                    const detail = expanded[workout.id];
                    const isExpanded = !!detail;

                    return (
                      <div key={workout.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
                        <button
                          onClick={() => toggleExpand(workout)}
                          className="w-full flex items-center justify-between px-4 py-4 text-left"
                        >
                          <div className="flex items-center gap-3">
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${MG_COLORS[workout.muscleGroup] || "bg-zinc-800 text-zinc-400 border-zinc-700"}`}>
                              {workout.muscleGroup}
                            </span>
                          </div>
                          {isExpanded ? <ChevronUp size={18} className="text-zinc-500" /> : <ChevronDown size={18} className="text-zinc-500" />}
                        </button>

                        {isExpanded && detail && (
                          <div className="border-t border-zinc-800 px-4 py-3 space-y-3">
                            {/* Group sets by exercise */}
                            {(() => {
                              const byExercise: Record<string, WorkoutSet[]> = {};
                              for (const s of detail.sets) {
                                const name = s.exerciseName || `Exercise ${s.exerciseId}`;
                                if (!byExercise[name]) byExercise[name] = [];
                                byExercise[name].push(s);
                              }

                              return Object.entries(byExercise).map(([name, sets]) => (
                                <div key={name}>
                                  <p className="text-sm font-semibold text-zinc-100 mb-1.5">{name}</p>
                                  <div className="space-y-1">
                                    {sets.map((s, i) => (
                                      <div key={i} className="flex items-center gap-2 text-sm">
                                        <span className="text-[10px] font-bold text-zinc-500 w-8">
                                          {s.setType === "warmup" ? "WU" : s.setType === "working" ? "WRK" : s.setType === "backoff" ? "BO" : s.setType?.toUpperCase()}
                                        </span>
                                        <span className="text-zinc-300">
                                          {s.weight ? `${s.weight} lbs` : "—"}
                                        </span>
                                        <span className="text-zinc-600">×</span>
                                        <span className="text-zinc-300">{s.reps || "—"} reps</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ));
                            })()}

                            {detail.notes && (
                              <p className="text-xs text-zinc-500 bg-zinc-800/50 rounded-lg px-3 py-2">
                                {detail.notes}
                              </p>
                            )}

                            {detail.sets.length === 0 && (
                              <p className="text-sm text-zinc-600">No sets logged</p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
