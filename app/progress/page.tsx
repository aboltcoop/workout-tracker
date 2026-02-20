"use client";

import { useState, useEffect } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import { TrendingUp, Search, ChevronDown } from "lucide-react";
import PageHeader from "@/components/PageHeader";

type Exercise = {
  id: number;
  name: string;
  muscleGroup: string | null;
};

type ProgressPoint = {
  date: string;
  weight: number | null;
  reps: number | null;
  setType: string;
  setNumber: number;
};

type HistoricalWeight = {
  id: number;
  exerciseId: number;
  programId: number | null;
  weekNumber: number;
  weight: string | null;
  programName: string | null;
};

type ExerciseProgress = {
  history: ProgressPoint[];
  historical: HistoricalWeight[];
};

const MUSCLE_GROUPS = ["", "Push", "Legs", "Push 2", "Pull"];

const MG_COLORS: Record<string, string> = {
  Push: "#f97316",
  Legs: "#3b82f6",
  "Push 2": "#a855f7",
  Pull: "#22c55e",
};

function parseWeight(w: string | null | undefined): number | null {
  if (!w) return null;
  const match = w.match(/[\d.]+/);
  return match ? parseFloat(match[0]) : null;
}

export default function ProgressPage() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [progress, setProgress] = useState<ExerciseProgress | null>(null);
  const [filterMG, setFilterMG] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/exercises").then(r => r.json()).then(setExercises);
  }, []);

  useEffect(() => {
    if (!selectedExercise) return;
    setLoading(true);
    fetch(`/api/progress?exerciseId=${selectedExercise.id}`)
      .then(r => r.json())
      .then(data => {
        setProgress(data);
        setLoading(false);
      });
  }, [selectedExercise]);

  // Build chart data from logged history + historical sheets
  function buildChartData(prog: ExerciseProgress) {
    const points: { label: string; weight: number; source: string }[] = [];

    // Historical from sheets (grouped by program)
    const byProgram: Record<string, { weekNumber: number; weight: string | null }[]> = {};
    for (const hw of prog.historical) {
      const key = hw.programName || "Unknown";
      if (!byProgram[key]) byProgram[key] = [];
      byProgram[key].push({ weekNumber: hw.weekNumber, weight: hw.weight });
    }

    for (const [program, weeks] of Object.entries(byProgram)) {
      const sorted = weeks.sort((a, b) => a.weekNumber - b.weekNumber);
      for (const w of sorted) {
        const wt = parseWeight(w.weight);
        if (wt) {
          points.push({ label: `${program} W${w.weekNumber}`, weight: wt, source: "historical" });
        }
      }
    }

    // Logged workouts (working sets max per date)
    const byDate: Record<string, number> = {};
    for (const h of prog.history) {
      if (h.setType !== "working") continue;
      const w = h.weight;
      if (!w) continue;
      const date = h.date || "unknown";
      if (!byDate[date] || w > byDate[date]) byDate[date] = w;
    }

    for (const [date, weight] of Object.entries(byDate)) {
      points.push({ label: date, weight, source: "logged" });
    }

    return points;
  }

  // Find max weight ever
  function getPersonalBest(prog: ExerciseProgress): { weight: number; source: string } | null {
    let best: { weight: number; source: string } | null = null;

    for (const hw of prog.historical) {
      const w = parseWeight(hw.weight);
      if (w && (!best || w > best.weight)) best = { weight: w, source: hw.programName || "Sheet" };
    }

    for (const h of prog.history) {
      if (h.weight && (!best || h.weight > best.weight)) best = { weight: h.weight, source: "Logged" };
    }

    return best;
  }

  const filteredExercises = exercises.filter(e => {
    if (filterMG && e.muscleGroup !== filterMG) return false;
    if (search && !e.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const chartData = progress ? buildChartData(progress) : [];
  const pb = progress ? getPersonalBest(progress) : null;
  const color = selectedExercise?.muscleGroup ? MG_COLORS[selectedExercise.muscleGroup] || "#f97316" : "#f97316";

  return (
    <div>
      <PageHeader title="Progress" subtitle="Track your gains" />

      <div className="px-4 py-4 space-y-4">
        {/* Exercise selector */}
        <div>
          <p className="text-xs text-zinc-500 uppercase tracking-wider mb-2 font-semibold">Select Exercise</p>

          {/* Filter pills */}
          <div className="flex gap-2 overflow-x-auto mb-3 pb-1">
            {MUSCLE_GROUPS.map(mg => (
              <button
                key={mg || "all"}
                onClick={() => setFilterMG(mg)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filterMG === mg ? "bg-orange-500 text-white" : "bg-zinc-800 text-zinc-400"
                }`}
              >
                {mg || "All"}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative mb-3">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              placeholder="Search exercises..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500 placeholder:text-zinc-600"
            />
          </div>

          {/* Exercise grid */}
          <div className="grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto">
            {filteredExercises.map(ex => (
              <button
                key={ex.id}
                onClick={() => setSelectedExercise(ex)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm text-left transition-all ${
                  selectedExercise?.id === ex.id
                    ? "bg-orange-500/10 border border-orange-500/30 text-orange-400"
                    : "bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                <span className="font-medium">{ex.name}</span>
                <span className="text-xs text-zinc-600">{ex.muscleGroup}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Chart */}
        {selectedExercise && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-bold text-zinc-100">{selectedExercise.name}</h2>
                <p className="text-xs text-zinc-500 mt-0.5">{selectedExercise.muscleGroup}</p>
              </div>
              {pb && (
                <div className="text-right">
                  <p className="text-xs text-zinc-500">All-time PR</p>
                  <p className="text-lg font-bold text-orange-400">{pb.weight} lbs</p>
                  <p className="text-[10px] text-zinc-600">{pb.source}</p>
                </div>
              )}
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12 bg-zinc-900 rounded-2xl border border-zinc-800">
                <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : chartData.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 bg-zinc-900 rounded-2xl border border-zinc-800 text-center">
                <TrendingUp size={32} className="text-zinc-700 mb-2" />
                <p className="text-zinc-500 text-sm">No data yet</p>
                <p className="text-zinc-600 text-xs mt-1">Log workouts to see your progress</p>
              </div>
            ) : (
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 9, fill: "#71717a" }}
                      tickLine={false}
                      axisLine={{ stroke: "#3f3f46" }}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "#71717a" }}
                      tickLine={false}
                      axisLine={{ stroke: "#3f3f46" }}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "#27272a",
                        border: "1px solid #3f3f46",
                        borderRadius: "12px",
                        color: "#f4f4f5",
                        fontSize: "12px",
                      }}
                      formatter={(value: number | undefined) => [`${value ?? ''} lbs`, "Weight"]}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke={color}
                      strokeWidth={2.5}
                      dot={{ fill: color, r: 3, strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: color }}
                    />
                  </LineChart>
                </ResponsiveContainer>

                {/* Data summary */}
                <div className="mt-3 grid grid-cols-3 gap-2 pt-3 border-t border-zinc-800">
                  <div className="text-center">
                    <p className="text-xs text-zinc-500">Data Points</p>
                    <p className="text-base font-bold text-zinc-100">{chartData.length}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-zinc-500">Starting</p>
                    <p className="text-base font-bold text-zinc-100">{chartData[0]?.weight ?? "—"} lbs</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-zinc-500">Latest</p>
                    <p className="text-base font-bold text-zinc-100">{chartData[chartData.length - 1]?.weight ?? "—"} lbs</p>
                  </div>
                </div>
              </div>
            )}

            {/* Historical breakdown */}
            {progress && progress.historical.length > 0 && (
              <div className="mt-4">
                <p className="text-xs text-zinc-500 uppercase tracking-wider font-semibold mb-2">Sheet History</p>
                <div className="space-y-2">
                  {/* Group by program */}
                  {(() => {
                    const byProgram: Record<string, HistoricalWeight[]> = {};
                    for (const hw of progress.historical) {
                      const key = hw.programName || "Unknown";
                      if (!byProgram[key]) byProgram[key] = [];
                      byProgram[key].push(hw);
                    }
                    return Object.entries(byProgram).map(([prog, weeks]) => (
                      <div key={prog} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
                        <p className="text-xs font-semibold text-zinc-400 mb-2">{prog}</p>
                        <div className="flex gap-2 flex-wrap">
                          {weeks.sort((a, b) => a.weekNumber - b.weekNumber).map(hw => (
                            hw.weight ? (
                              <div key={hw.id} className="flex flex-col items-center bg-zinc-800 rounded-lg px-2.5 py-1.5">
                                <span className="text-[9px] text-zinc-500">W{hw.weekNumber}</span>
                                <span className="text-xs font-bold text-zinc-200">{hw.weight}</span>
                              </div>
                            ) : null
                          ))}
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            )}
          </div>
        )}

        {!selectedExercise && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <TrendingUp size={40} className="text-zinc-700 mb-3" />
            <p className="text-zinc-400 font-medium">Select an exercise above</p>
            <p className="text-zinc-600 text-sm mt-1">See your weight progression over time</p>
          </div>
        )}
      </div>
    </div>
  );
}
