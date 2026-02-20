"use client";

import { useState, useEffect } from "react";
import { LayoutGrid, ChevronDown, ChevronUp, Calendar, Dumbbell } from "lucide-react";
import PageHeader from "@/components/PageHeader";

type Program = {
  id: number;
  name: string;
  splitStructure: string | null;
  notes: string | null;
  createdAt: string | null;
};

type ProgramExercise = {
  programExercise: {
    id: number;
    muscleGroup: string;
    orderIndex: number | null;
    setsReps: string | null;
    intensity: string | null;
    tempo: string | null;
    coachNotes: string | null;
  };
  exercise: {
    id: number;
    name: string;
    muscleGroup: string | null;
    defaultSetsReps: string | null;
  } | null;
};

type ProgramDetail = {
  program: Program;
  exercises: ProgramExercise[];
};

const DAYS_ORDER = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const MG_BADGE_COLORS: Record<string, string> = {
  Push: "bg-orange-900/50 text-orange-400",
  Legs: "bg-blue-900/50 text-blue-400",
  "Push 2": "bg-purple-900/50 text-purple-400",
  Pull: "bg-green-900/50 text-green-400",
  Rest: "bg-zinc-800 text-zinc-500",
};

export default function ProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [expanded, setExpanded] = useState<Record<number, ProgramDetail>>({});
  const [expandedExMG, setExpandedExMG] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/programs")
      .then(r => r.json())
      .then(data => {
        setPrograms(data);
        setLoading(false);
        // Auto-expand first program
        if (data.length > 0) toggleExpand(data[0]);
      });
  }, []);

  async function toggleExpand(program: Program) {
    if (expanded[program.id]) {
      setExpanded(prev => {
        const next = { ...prev };
        delete next[program.id];
        return next;
      });
      return;
    }

    const res = await fetch(`/api/programs/${program.id}`);
    const data = await res.json();
    setExpanded(prev => ({ ...prev, [program.id]: data }));
  }

  return (
    <div>
      <PageHeader title="Programs" subtitle="Your training programs" />

      <div className="px-4 py-4 space-y-4">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-6 h-6 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : programs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <LayoutGrid size={40} className="text-zinc-700 mb-3" />
            <p className="text-zinc-400 font-medium">No programs yet</p>
            <p className="text-zinc-600 text-sm mt-1">Run the seed to import your Google Sheet programs</p>
          </div>
        ) : (
          programs.map(program => {
            const detail = expanded[program.id];
            const isExpanded = !!detail;
            const split = program.splitStructure ? JSON.parse(program.splitStructure) : {};

            // Group exercises by muscle group
            const byMG: Record<string, ProgramExercise[]> = {};
            if (detail) {
              for (const pe of detail.exercises) {
                const mg = pe.programExercise.muscleGroup;
                if (!byMG[mg]) byMG[mg] = [];
                byMG[mg].push(pe);
              }
            }

            return (
              <div key={program.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
                {/* Program header */}
                <button
                  onClick={() => toggleExpand(program)}
                  className="w-full flex items-center justify-between px-4 py-4 text-left"
                >
                  <div>
                    <p className="font-bold text-zinc-100">{program.name}</p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {Object.entries(split).filter(([, v]) => v !== "Rest").length} training days / week
                    </p>
                  </div>
                  {isExpanded ? <ChevronUp size={18} className="text-zinc-500" /> : <ChevronDown size={18} className="text-zinc-500" />}
                </button>

                {isExpanded && detail && (
                  <div className="border-t border-zinc-800">
                    {/* Weekly split */}
                    <div className="px-4 py-3 border-b border-zinc-800">
                      <p className="text-xs text-zinc-500 uppercase tracking-wider font-semibold mb-2">Weekly Split</p>
                      <div className="grid grid-cols-7 gap-1">
                        {DAYS_ORDER.map(day => {
                          const mg = split[day] || "Rest";
                          return (
                            <div key={day} className="flex flex-col items-center gap-1">
                              <span className="text-[9px] text-zinc-600 uppercase">{day.slice(0, 2)}</span>
                              <span className={`text-[9px] font-bold px-1.5 py-1 rounded-md text-center w-full ${MG_BADGE_COLORS[mg] || "bg-zinc-800 text-zinc-500"}`}>
                                {mg === "Rest" ? "–" : mg.split(" ")[0]}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Exercises by muscle group */}
                    {Object.entries(byMG).map(([mg, exercises]) => {
                      const key = `${program.id}-${mg}`;
                      const mgExpanded = expandedExMG[key] !== false; // default open

                      return (
                        <div key={mg} className="border-b border-zinc-800 last:border-b-0">
                          <button
                            onClick={() => setExpandedExMG(prev => ({ ...prev, [key]: !mgExpanded }))}
                            className="w-full flex items-center justify-between px-4 py-3"
                          >
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded-md text-xs font-bold ${MG_BADGE_COLORS[mg] || "bg-zinc-800 text-zinc-500"}`}>
                                {mg}
                              </span>
                              <span className="text-xs text-zinc-500">{exercises.length} exercises</span>
                            </div>
                            {mgExpanded ? <ChevronUp size={14} className="text-zinc-600" /> : <ChevronDown size={14} className="text-zinc-600" />}
                          </button>

                          {mgExpanded && (
                            <div className="px-4 pb-3 space-y-2">
                              {exercises
                                .sort((a, b) => (a.programExercise.orderIndex || 0) - (b.programExercise.orderIndex || 0))
                                .map((pe, i) => {
                                  const ex = pe.exercise;
                                  const setsReps = pe.programExercise.setsReps || ex?.defaultSetsReps;
                                  const intensity = pe.programExercise.intensity;
                                  const tempo = pe.programExercise.tempo;
                                  const notes = pe.programExercise.coachNotes;

                                  return (
                                    <div key={pe.programExercise.id} className="bg-zinc-800/50 rounded-xl p-3">
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="flex-1 min-w-0">
                                          <p className="text-sm font-semibold text-zinc-100">{ex?.name || "Unknown"}</p>
                                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                                            {setsReps && (
                                              <span className="text-[11px] bg-zinc-700 text-zinc-300 px-2 py-0.5 rounded-md font-medium">{setsReps}</span>
                                            )}
                                            {intensity && (
                                              <span className="text-[11px] bg-zinc-700 text-zinc-400 px-2 py-0.5 rounded-md">{intensity}</span>
                                            )}
                                            {tempo && (
                                              <span className="text-[11px] bg-zinc-700 text-zinc-400 px-2 py-0.5 rounded-md font-mono">{tempo}</span>
                                            )}
                                          </div>
                                          {notes && (
                                            <p className="text-xs text-zinc-500 mt-1.5 leading-relaxed">💬 {notes}</p>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
