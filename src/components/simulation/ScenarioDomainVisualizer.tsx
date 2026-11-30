"use client";

import React from "react";
import type { SimulationSnapshot, Scenario } from "@/lib/simulation/types";

export interface ScenarioDomainVisualizerProps {
  scenarioId: string;
  snapshot: SimulationSnapshot;
}

export const ScenarioDomainVisualizer: React.FC<ScenarioDomainVisualizerProps> = ({
  scenarioId,
  snapshot,
}) => {
  // 1. PRODUCER-CONSUMER PROBLEM VISUALIZER
  if (
    scenarioId === "scenario-producer-consumer" ||
    scenarioId === "producer-consumer" ||
    scenarioId === "exp-producer-consumer"
  ) {
    const semEmpty = snapshot.semaphores?.find((s) => s.id === "sem-empty" || s.name === "empty");
    const semFull = snapshot.semaphores?.find((s) => s.id === "sem-full" || s.name === "full");
    const semMutex = snapshot.semaphores?.find((s) => s.id === "sem-mutex" || s.name === "mutex");
    const bufferVar = snapshot.sharedVariables?.find((v) => v.name === "buffer" || v.id === "var-buffer");

    const producer = snapshot.threads.find((t) => t.id === "thread-producer");
    const consumer = snapshot.threads.find((t) => t.id === "thread-consumer");

    const hasItem = (bufferVar && Number(bufferVar.currentValue) > 0) || (semFull && semFull.currentValue > 0);
    const itemValue = bufferVar ? bufferVar.currentValue : 0;

    return (
      <div className="lab-card overflow-hidden border-blue-200 bg-gradient-to-b from-blue-50/40 to-white">
        {/* Header */}
        <div className="border-b border-blue-100 bg-blue-50/80 px-5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-lg">🏭</span>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Producer-Consumer: Real-Time Bounded Buffer Metaphor
            </h3>
          </div>
          <span className="text-xs font-semibold text-blue-700 bg-white px-2.5 py-0.5 rounded-full border border-blue-200">
            Buffer Capacity: 1 Item
          </span>
        </div>

        <div className="p-5 space-y-5">
          {/* Visual Conveyor & Buffer */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            {/* PRODUCER (Chef / Supplier) */}
            <div
              className={`p-4 rounded-xl border transition-all text-center space-y-2 ${
                producer?.state === "RUNNING"
                  ? "bg-emerald-50 border-emerald-300 ring-2 ring-emerald-500/20 shadow-xs"
                  : "bg-white border-slate-200"
              }`}
            >
              <div className="text-2xl">👨‍🍳</div>
              <div className="font-bold text-sm text-slate-900">Producer Thread</div>
              <span
                className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded border ${
                  producer?.state === "RUNNING"
                    ? "bg-emerald-100 text-emerald-800 border-emerald-300 animate-pulse"
                    : producer?.state === "DONE"
                    ? "bg-slate-100 text-slate-600 border-slate-300"
                    : "bg-blue-50 text-blue-700 border-blue-200"
                }`}
              >
                {producer?.state}
              </span>
              <p className="text-xs text-slate-600 leading-snug">
                {producer?.state === "DONE"
                  ? "Finished producing item"
                  : producer?.state === "RUNNING"
                  ? "Active in critical section: putting item in buffer"
                  : "Waiting in ready queue"}
              </p>
            </div>

            {/* BOUNDED BUFFER SLOT (Shared Table) */}
            <div className="p-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-center space-y-2.5 relative">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Shared Buffer Slot
              </div>

              {/* The Item */}
              <div
                className={`w-28 h-20 mx-auto rounded-xl border flex flex-col items-center justify-center transition-all ${
                  hasItem
                    ? "bg-amber-100 border-amber-300 text-amber-900 shadow-md scale-105"
                    : "bg-white border-slate-200 text-slate-400"
                }`}
              >
                {hasItem ? (
                  <>
                    <span className="text-2xl animate-bounce">📦</span>
                    <span className="text-xs font-extrabold mt-0.5">Item #{String(itemValue)}</span>
                    <span className="text-[10px] text-amber-700 font-semibold">Ready to Eat</span>
                  </>
                ) : (
                  <>
                    <span className="text-xl opacity-40">⚪</span>
                    <span className="text-xs font-semibold text-slate-400">Empty Slot</span>
                    <span className="text-[10px] text-slate-400">Waiting for Cook</span>
                  </>
                )}
              </div>

              {/* Mutex lock indicator on table */}
              <div className="text-[11px] font-mono font-semibold flex items-center justify-center gap-1.5">
                <span>Table Mutex:</span>
                {semMutex?.currentValue === 0 ? (
                  <span className="text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                    🔒 LOCKED (Being touched)
                  </span>
                ) : (
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    🔓 FREE
                  </span>
                )}
              </div>
            </div>

            {/* CONSUMER (Customer / Eater) */}
            <div
              className={`p-4 rounded-xl border transition-all text-center space-y-2 ${
                consumer?.state === "RUNNING"
                  ? "bg-emerald-50 border-emerald-300 ring-2 ring-emerald-500/20 shadow-xs"
                  : consumer?.state === "BLOCKED"
                  ? "bg-amber-50 border-amber-300 ring-2 ring-amber-500/20 shadow-xs"
                  : "bg-white border-slate-200"
              }`}
            >
              <div className="text-2xl">🍽️</div>
              <div className="font-bold text-sm text-slate-900">Consumer Thread</div>
              <span
                className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded border ${
                  consumer?.state === "RUNNING"
                    ? "bg-emerald-100 text-emerald-800 border-emerald-300 animate-pulse"
                    : consumer?.state === "BLOCKED"
                    ? "bg-amber-100 text-amber-800 border-amber-300"
                    : consumer?.state === "DONE"
                    ? "bg-slate-100 text-slate-600 border-slate-300"
                    : "bg-blue-50 text-blue-700 border-blue-200"
                }`}
              >
                {consumer?.state}
              </span>
              <p className="text-xs text-slate-600 leading-snug">
                {consumer?.state === "DONE"
                  ? "Finished consuming item (Got Item #42)"
                  : consumer?.state === "BLOCKED"
                  ? "Sleeping: plate is empty, waiting for Producer to signal full"
                  : consumer?.state === "RUNNING"
                  ? "Taking item from buffer plate"
                  : "Waiting in ready queue"}
              </p>
            </div>
          </div>

          {/* 3 SEMAPHORES EXPLAINED WITH VISUAL METERS */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <span>Dijkstra's 3 Semaphores (The Synchronization Traffic Lights):</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {/* empty semaphore */}
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                <div className="flex items-center justify-between font-bold">
                  <span className="text-slate-800">1. Semaphore 'empty'</span>
                  <span
                    className={`font-mono px-2 py-0.5 rounded ${
                      (semEmpty?.currentValue ?? 0) > 0
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    permits = {semEmpty?.currentValue ?? 0}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  <strong>Question:</strong> "Is there room for producer to put an item?"
                  <br />
                  {(semEmpty?.currentValue ?? 0) > 0
                    ? "✅ YES (1 slot available). Producer can proceed."
                    : "❌ NO (0 slots). Producer must wait to avoid Overflow."}
                </p>
              </div>

              {/* full semaphore */}
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                <div className="flex items-center justify-between font-bold">
                  <span className="text-slate-800">2. Semaphore 'full'</span>
                  <span
                    className={`font-mono px-2 py-0.5 rounded ${
                      (semFull?.currentValue ?? 0) > 0
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    permits = {semFull?.currentValue ?? 0}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  <strong>Question:</strong> "Is there food ready for consumer to take?"
                  <br />
                  {(semFull?.currentValue ?? 0) > 0
                    ? "✅ YES (Item ready!). Consumer can eat."
                    : "❌ NO (Buffer empty). Consumer must sleep to avoid Underflow."}
                </p>
              </div>

              {/* mutex semaphore */}
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                <div className="flex items-center justify-between font-bold">
                  <span className="text-slate-800">3. Binary Semaphore 'mutex'</span>
                  <span
                    className={`font-mono px-2 py-0.5 rounded ${
                      (semMutex?.currentValue ?? 0) === 1
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    mutex = {semMutex?.currentValue ?? 1}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  <strong>Question:</strong> "Can someone touch the buffer right now?"
                  <br />
                  {(semMutex?.currentValue ?? 0) === 1
                    ? "✅ UNLOCKED. Free to enter critical section."
                    : "🔒 LOCKED. Mutual exclusion active (one at a time)."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. SHARED COUNTER RACE CONDITION VISUALIZER
  if (
    scenarioId === "scenario-race-condition" ||
    scenarioId === "race-condition" ||
    scenarioId === "exp-shared-counter"
  ) {
    const counterVar = snapshot.sharedVariables?.find((v) => v.name === "counter");
    const val = counterVar ? Number(counterVar.currentValue) : 0;
    const r1 = snapshot.threadRegisters?.["thread-a"]?.["R1"];
    const r2 = snapshot.threadRegisters?.["thread-b"]?.["R2"];

    return (
      <div className="lab-card overflow-hidden border-amber-200 bg-gradient-to-b from-amber-50/40 to-white">
        <div className="border-b border-amber-100 bg-amber-50/80 px-5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-lg">⚠️</span>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Race Condition: Lost Update Explainer
            </h3>
          </div>
          <span className="text-xs font-semibold text-amber-800 bg-white px-2.5 py-0.5 rounded-full border border-amber-200">
            Expected Final: 2 | Actual Final: {val}
          </span>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            {/* THREAD A SCRATCHPAD */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white text-center space-y-1.5 shadow-2xs">
              <div className="font-bold text-xs text-slate-800">Thread A (Worker 1)</div>
              <div className="text-xs font-mono text-slate-500">Local Register R1</div>
              <div className="text-2xl font-extrabold font-mono text-blue-700 bg-blue-50 py-1 rounded border border-blue-200">
                {r1 !== undefined ? String(r1) : "—"}
              </div>
              <p className="text-[11px] text-slate-500">Reads counter → adds 1 → writes back</p>
            </div>

            {/* SHARED RAM COUNTER */}
            <div className="p-4 rounded-xl border-2 border-slate-300 bg-slate-50 text-center space-y-1.5 shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Shared RAM Variable (counter)
              </div>
              <div className="text-4xl font-extrabold font-mono text-purple-700">
                {String(val)}
              </div>
              <div className="text-[11px] font-semibold text-slate-500">
                Initial: 0 → Target after 2 increments: 2
              </div>
            </div>

            {/* THREAD B SCRATCHPAD */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white text-center space-y-1.5 shadow-2xs">
              <div className="font-bold text-xs text-slate-800">Thread B (Worker 2)</div>
              <div className="text-xs font-mono text-slate-500">Local Register R2</div>
              <div className="text-2xl font-extrabold font-mono text-purple-700 bg-purple-50 py-1 rounded border border-purple-200">
                {r2 !== undefined ? String(r2) : "—"}
              </div>
              <p className="text-[11px] text-slate-500">Reads counter → adds 1 → writes back</p>
            </div>
          </div>

          <div className="p-3 bg-white rounded-lg border border-amber-200 text-xs text-slate-700 leading-relaxed">
            <strong className="text-amber-900 font-bold">Why the Race Condition happens:</strong> Without a mutex lock, Thread B reads <code className="bg-slate-100 px-1 py-0.5 rounded">counter = 0</code> into $R_2$ <em>before</em> Thread A commits its increment. Both threads compute $0 + 1 = 1$, and both write back $1$. Thread B silently overwrites Thread A's work, losing an increment!
          </div>
        </div>
      </div>
    );
  }

  // Fallback / default
  return null;
};
