"use client";

import React from "react";
import type {
  SimulationSnapshot,
  ThreadState,
  ThreadDefinition,
} from "@/lib/simulation/types";

export interface CpuDispatcherVisualizerProps {
  snapshot: SimulationSnapshot;
  isRunning?: boolean;
}

export const CpuDispatcherVisualizer: React.FC<CpuDispatcherVisualizerProps> = ({
  snapshot,
  isRunning = false,
}) => {
  const activeThread = snapshot.activeThreadId
    ? snapshot.threads.find((t) => t.id === snapshot.activeThreadId)
    : null;

  const currentOp = activeThread
    ? activeThread.operations[activeThread.currentOperationIndex]
    : null;

  const registers = activeThread && snapshot.threadRegisters
    ? snapshot.threadRegisters[activeThread.id] || {}
    : {};

  const registerEntries = Object.entries(registers);

  // Group threads by their 5-state lifecycle
  const threadsByState: Record<ThreadState, ThreadDefinition[]> = {
    NEW: [],
    READY: [],
    RUNNING: [],
    BLOCKED: [],
    DONE: [],
  };

  snapshot.threads.forEach((t) => {
    if (threadsByState[t.state]) {
      threadsByState[t.state].push(t);
    }
  });

  return (
    <div className="lab-card overflow-hidden">
      {/* Header */}
      <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse" />
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            CPU Core & Thread Dispatcher Architecture
          </h2>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="text-slate-500 font-medium">Clock:</span>
          <span className="bg-white px-2 py-0.5 rounded border border-slate-200 font-bold text-slate-800">
            T = {snapshot.logicalTime}
          </span>
          <span className="text-slate-500 font-medium ml-2">Scheduler:</span>
          <span className="bg-white px-2 py-0.5 rounded border border-slate-200 font-bold text-blue-700">
            {snapshot.schedulingPolicy}
          </span>
        </div>
      </div>

      {/* Main 3-Column Visual Pipeline */}
      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* COLUMN 1: READY QUEUE (FIFO SCHEDULER PIPELINE) */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                Ready Queue (FIFO)
              </span>
              <span className="text-[11px] font-mono font-bold text-slate-500">
                {snapshot.readyQueue.length} queued
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {snapshot.readyQueue.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400 italic">
                  Ready queue is empty
                </div>
              ) : (
                snapshot.readyQueue.map((threadId, index) => {
                  const thread = snapshot.threads.find((t) => t.id === threadId);
                  const isHead = index === 0;
                  return (
                    <div
                      key={threadId}
                      className={`p-2.5 rounded-lg border text-xs flex items-center justify-between transition-all ${
                        isHead
                          ? "bg-blue-50 border-blue-300 ring-2 ring-blue-500/20 shadow-2xs"
                          : "bg-white border-slate-200 text-slate-700"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] ${
                            isHead
                              ? "bg-blue-600 text-white"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {index + 1}
                        </span>
                        <div>
                          <div className="font-bold text-slate-900">
                            {thread ? thread.name : threadId}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            Priority: {thread?.priority ?? 1}
                          </div>
                        </div>
                      </div>
                      {isHead && (
                        <span className="text-[10px] font-bold text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200 animate-pulse">
                          Next Dispatch →
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="text-[11px] text-slate-500 bg-white p-2.5 rounded-lg border border-slate-200 leading-snug">
            <strong>Dispatcher Invariant:</strong> Head of queue enters CPU when quantum expires or running thread yields/blocks.
          </div>
        </div>

        {/* COLUMN 2: ACTIVE CPU EXECUTION UNIT (CORE 0) */}
        <div
          className={`lg:col-span-5 rounded-xl border p-4 flex flex-col justify-between space-y-3 transition-all ${
            activeThread
              ? "bg-emerald-50/40 border-emerald-300 ring-2 ring-emerald-500/20 shadow-xs"
              : "bg-slate-50/60 border-slate-200"
          }`}
        >
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    activeThread
                      ? "bg-emerald-500 animate-ping"
                      : "bg-slate-400"
                  }`}
                />
                CPU Execution Unit (Core 0)
              </span>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                  activeThread
                    ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                    : "bg-slate-100 text-slate-600 border-slate-200"
                }`}
              >
                {activeThread ? "EXECUTING" : "IDLE"}
              </span>
            </div>

            {/* Currently Running Thread Details */}
            <div className="mt-3 space-y-3">
              {activeThread ? (
                <>
                  <div className="bg-white p-3 rounded-lg border border-emerald-200 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-extrabold text-slate-900">
                        {activeThread.name}
                      </div>
                      <span className="text-xs font-mono text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        Op {activeThread.currentOperationIndex + 1} of{" "}
                        {activeThread.operations.length}
                      </span>
                    </div>

                    {/* Instruction Register (IR) */}
                    {currentOp && (
                      <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 font-mono text-xs space-y-1">
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">
                          Instruction Register (IR):
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold text-[11px] border border-blue-200">
                            {currentOp.type}
                          </span>
                          <span className="text-slate-800 text-[11px] font-sans truncate">
                            {currentOp.description}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-slate-500 font-semibold">
                        <span>Thread Execution Progress</span>
                        <span>
                          {Math.round(
                            ((activeThread.currentOperationIndex + 1) /
                              activeThread.operations.length) *
                              100
                          )}
                          %
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-emerald-500 h-1.5 rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(
                              100,
                              ((activeThread.currentOperationIndex + 1) /
                                activeThread.operations.length) *
                                100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Private CPU Registers */}
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 text-xs">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Thread Private Registers:
                    </div>
                    {registerEntries.length === 0 ? (
                      <div className="text-slate-400 italic text-[11px]">
                        No active registers in use
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 font-mono">
                        {registerEntries.map(([regName, val]) => (
                          <div
                            key={regName}
                            className="flex items-center justify-between p-1.5 bg-slate-50 rounded border border-slate-200"
                          >
                            <span className="font-bold text-slate-600">{regName}:</span>
                            <span className="font-extrabold text-blue-700 bg-white px-2 py-0.5 rounded border border-slate-200 shadow-2xs">
                              {String(val)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="py-10 text-center text-xs text-slate-500 space-y-2">
                  <div className="w-8 h-8 mx-auto rounded-full bg-slate-200 flex items-center justify-center text-slate-500">
                    ⏸
                  </div>
                  <div className="font-semibold text-slate-700">CPU is currently IDLE</div>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                    Click <strong>Step</strong> or <strong>Run</strong> to dispatch the next ready thread into Core 0.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="text-[11px] text-slate-500 bg-white p-2.5 rounded-lg border border-slate-200 leading-snug">
            <strong>CPU Clock:</strong> 1 instruction / tick. Round-Robin Quantum:{" "}
            {snapshot.timeQuantum ?? 1} tick.
          </div>
        </div>

        {/* COLUMN 3: SHARED MEMORY & SYNCHRONIZATION BUS */}
        <div className="lg:col-span-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-purple-500" />
                Shared Memory Bus
              </span>
              <span className="text-[10px] font-mono text-slate-500">RAM & Locks</span>
            </div>

            <div className="mt-3 space-y-2.5">
              {/* Shared RAM Variables */}
              <div className="space-y-1">
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Shared Variables:
                </div>
                {(!snapshot.sharedVariables || snapshot.sharedVariables.length === 0) ? (
                  <div className="text-[11px] text-slate-400 italic p-1.5 bg-white rounded border border-slate-200">
                    No shared memory configured
                  </div>
                ) : (
                  snapshot.sharedVariables.map((v) => (
                    <div
                      key={v.id}
                      className="p-2 bg-white rounded-lg border border-slate-200 flex items-center justify-between shadow-2xs"
                    >
                      <span className="font-mono text-xs font-bold text-slate-800">
                        {v.name}
                      </span>
                      <span className="font-mono text-xs font-extrabold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                        {String(v.currentValue)}
                      </span>
                    </div>
                  ))
                )}
              </div>

              {/* Mutex Locks */}
              <div className="space-y-1">
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Mutex Locks:
                </div>
                {(!snapshot.locks || snapshot.locks.length === 0) ? (
                  <div className="text-[11px] text-slate-400 italic p-1.5 bg-white rounded border border-slate-200">
                    No mutexes configured
                  </div>
                ) : (
                  snapshot.locks.map((lock) => (
                    <div
                      key={lock.id}
                      className="p-2 bg-white rounded-lg border border-slate-200 flex items-center justify-between text-xs shadow-2xs"
                    >
                      <span className="font-bold text-slate-800">{lock.name}</span>
                      {lock.ownerThreadId ? (
                        <span className="font-mono text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                          LOCKED ({lock.ownerThreadId})
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          FREE
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Semaphores */}
              {snapshot.semaphores && snapshot.semaphores.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Semaphores:
                  </div>
                  {snapshot.semaphores.map((sem) => (
                    <div
                      key={sem.id}
                      className="p-2 bg-white rounded-lg border border-slate-200 flex items-center justify-between text-xs shadow-2xs"
                    >
                      <span className="font-bold text-slate-800">{sem.name}</span>
                      <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        permits: {sem.currentValue}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="text-[11px] text-slate-500 bg-white p-2.5 rounded-lg border border-slate-200 leading-snug">
            Atomic memory operations guarantee immediate coherency across all threads.
          </div>
        </div>
      </div>

      {/* 5-State OS Thread Lifecycle Pipeline */}
      <div className="border-t border-slate-200 bg-slate-50/50 px-5 py-4">
        <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5 flex items-center gap-2">
          <span>Operating System Thread Lifecycle State Machine:</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {/* NEW */}
          <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-center">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              NEW
            </div>
            <div className="text-base font-bold text-slate-700 mt-0.5">
              {threadsByState.NEW.length}
            </div>
            <div className="text-[10px] text-slate-400 mt-1 truncate">
              {threadsByState.NEW.map((t) => t.name).join(", ") || "—"}
            </div>
          </div>

          {/* READY */}
          <div
            className={`p-2.5 rounded-lg border text-center transition-all ${
              threadsByState.READY.length > 0
                ? "bg-blue-50/60 border-blue-300 ring-1 ring-blue-400/20"
                : "bg-white border-slate-200"
            }`}
          >
            <div className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">
              READY
            </div>
            <div className="text-base font-bold text-blue-900 mt-0.5">
              {threadsByState.READY.length}
            </div>
            <div className="text-[10px] text-blue-600 font-semibold mt-1 truncate">
              {threadsByState.READY.map((t) => t.name).join(", ") || "—"}
            </div>
          </div>

          {/* RUNNING */}
          <div
            className={`p-2.5 rounded-lg border text-center transition-all ${
              threadsByState.RUNNING.length > 0
                ? "bg-emerald-50/60 border-emerald-300 ring-2 ring-emerald-500/20 shadow-2xs"
                : "bg-white border-slate-200"
            }`}
          >
            <div className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider flex items-center justify-center gap-1">
              {threadsByState.RUNNING.length > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              )}
              RUNNING
            </div>
            <div className="text-base font-bold text-emerald-900 mt-0.5">
              {threadsByState.RUNNING.length}
            </div>
            <div className="text-[10px] text-emerald-700 font-bold mt-1 truncate">
              {threadsByState.RUNNING.map((t) => t.name).join(", ") || "—"}
            </div>
          </div>

          {/* BLOCKED */}
          <div
            className={`p-2.5 rounded-lg border text-center transition-all ${
              threadsByState.BLOCKED.length > 0
                ? "bg-amber-50/60 border-amber-300 ring-1 ring-amber-400/20"
                : "bg-white border-slate-200"
            }`}
          >
            <div className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">
              BLOCKED
            </div>
            <div className="text-base font-bold text-amber-900 mt-0.5">
              {threadsByState.BLOCKED.length}
            </div>
            <div className="text-[10px] text-amber-700 font-semibold mt-1 truncate">
              {threadsByState.BLOCKED.map((t) => t.name).join(", ") || "—"}
            </div>
          </div>

          {/* DONE */}
          <div
            className={`p-2.5 rounded-lg border text-center transition-all ${
              threadsByState.DONE.length > 0
                ? "bg-slate-100 border-slate-300"
                : "bg-white border-slate-200"
            }`}
          >
            <div className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">
              DONE
            </div>
            <div className="text-base font-bold text-slate-800 mt-0.5">
              {threadsByState.DONE.length}
            </div>
            <div className="text-[10px] text-slate-500 mt-1 truncate">
              {threadsByState.DONE.map((t) => t.name).join(", ") || "—"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
