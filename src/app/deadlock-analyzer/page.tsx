"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DashboardLayout } from "@/components/DashboardLayout";
import { deadlockScenario } from "@/lib/simulation/scenarios";
import { createInitialSnapshot } from "@/lib/simulation/engine";
import { stepSimulation } from "@/lib/simulation/controller";
import { analyzeSimulation } from "@/lib/simulation/diagnostics";
import type { Scenario, LockDefinition } from "@/lib/simulation/types";
import {
  WaitForGraph,
  ResourceMonitor,
  ThreadStateTable,
} from "@/components/simulation";
import {
  PlayCircleIcon,
  RotateCcwIcon,
  StepForwardIcon,
  ShieldAlertIcon,
  CheckCircleIcon,
} from "@/components/icons";

/**
 * Predefined scenario: Safe Hierarchical Lock Ordering
 * Both threads acquire Lock A first, then Lock B, obeying total order L_A < L_B.
 */
function createSafeHierarchicalScenario(): Scenario {
  return {
    id: "scenario-safe-hierarchical",
    name: "Safe Hierarchical Lock Ordering",
    description:
      "Both threads acquire Lock A before Lock B, strictly enforcing a global total ordering (L_A < L_B). Thread B waits until Thread A releases Lock A without creating a circular wait. The system completes safely.",
    schedulingPolicy: "ROUND_ROBIN",
    timeQuantum: 1,
    resources: [],
    sharedVariables: [],
    semaphores: [],
    locks: [
      { id: "lock-a", name: "Lock A", ownerThreadId: null, waitingQueue: [] },
      { id: "lock-b", name: "Lock B", ownerThreadId: null, waitingQueue: [] },
    ],
    threads: [
      {
        id: "thread-a",
        name: "Thread A",
        priority: 1,
        state: "READY",
        currentOperationIndex: 0,
        heldLocks: [],
        waitingReason: null,
        operations: [
          {
            id: "op-safe-a-1",
            type: "ACQUIRE_LOCK",
            resourceId: "lock-a",
            description: "Thread A requests and acquires Lock A",
            duration: 1,
          },
          {
            id: "op-safe-a-2",
            type: "ACQUIRE_LOCK",
            resourceId: "lock-b",
            description: "Thread A requests and acquires Lock B",
            duration: 1,
          },
          {
            id: "op-safe-a-3",
            type: "COMPUTE",
            description: "Thread A executes work in critical section",
            duration: 1,
          },
          {
            id: "op-safe-a-4",
            type: "RELEASE_LOCK",
            resourceId: "lock-b",
            description: "Thread A releases Lock B",
            duration: 1,
          },
          {
            id: "op-safe-a-5",
            type: "RELEASE_LOCK",
            resourceId: "lock-a",
            description: "Thread A releases Lock A",
            duration: 1,
          },
        ],
      },
      {
        id: "thread-b",
        name: "Thread B",
        priority: 1,
        state: "READY",
        currentOperationIndex: 0,
        heldLocks: [],
        waitingReason: null,
        operations: [
          {
            id: "op-safe-b-1",
            type: "ACQUIRE_LOCK",
            resourceId: "lock-a",
            description: "Thread B requests Lock A (blocks until Thread A releases it)",
            duration: 1,
          },
          {
            id: "op-safe-b-2",
            type: "ACQUIRE_LOCK",
            resourceId: "lock-b",
            description: "Thread B requests and acquires Lock B",
            duration: 1,
          },
          {
            id: "op-safe-b-3",
            type: "COMPUTE",
            description: "Thread B executes work in critical section",
            duration: 1,
          },
          {
            id: "op-safe-b-4",
            type: "RELEASE_LOCK",
            resourceId: "lock-b",
            description: "Thread B releases Lock B",
            duration: 1,
          },
          {
            id: "op-safe-b-5",
            type: "RELEASE_LOCK",
            resourceId: "lock-a",
            description: "Thread B releases Lock A",
            duration: 1,
          },
        ],
      },
    ],
  };
}

/**
 * Predefined scenario: 3-Thread Circular Wait Ring
 * Thread A: Lock A -> Lock B
 * Thread B: Lock B -> Lock C
 * Thread C: Lock C -> Lock A
 */
function createThreeThreadDeadlockScenario(): Scenario {
  return {
    id: "scenario-three-thread-deadlock",
    name: "Three-Thread Circular Wait Ring",
    description:
      "A 3-node cyclic dependency ring: Thread A holds Lock A and waits for Lock B; Thread B holds Lock B and waits for Lock C; Thread C holds Lock C and waits for Lock A. Forms a 3-way circular wait cycle in the Wait-For Graph.",
    schedulingPolicy: "ROUND_ROBIN",
    timeQuantum: 1,
    resources: [],
    sharedVariables: [],
    semaphores: [],
    locks: [
      { id: "lock-a", name: "Lock A", ownerThreadId: null, waitingQueue: [] },
      { id: "lock-b", name: "Lock B", ownerThreadId: null, waitingQueue: [] },
      { id: "lock-c", name: "Lock C", ownerThreadId: null, waitingQueue: [] },
    ],
    threads: [
      {
        id: "thread-a",
        name: "Thread A",
        priority: 1,
        state: "READY",
        currentOperationIndex: 0,
        heldLocks: [],
        waitingReason: null,
        operations: [
          {
            id: "op-3d-a-1",
            type: "ACQUIRE_LOCK",
            resourceId: "lock-a",
            description: "Thread A acquires Lock A",
            duration: 1,
          },
          {
            id: "op-3d-a-2",
            type: "ACQUIRE_LOCK",
            resourceId: "lock-b",
            description: "Thread A requests Lock B (blocks, held by Thread B)",
            duration: 1,
          },
          {
            id: "op-3d-a-3",
            type: "COMPUTE",
            description: "Thread A executes work",
            duration: 1,
          },
          {
            id: "op-3d-a-4",
            type: "RELEASE_LOCK",
            resourceId: "lock-b",
            description: "Thread A releases Lock B",
            duration: 1,
          },
          {
            id: "op-3d-a-5",
            type: "RELEASE_LOCK",
            resourceId: "lock-a",
            description: "Thread A releases Lock A",
            duration: 1,
          },
        ],
      },
      {
        id: "thread-b",
        name: "Thread B",
        priority: 1,
        state: "READY",
        currentOperationIndex: 0,
        heldLocks: [],
        waitingReason: null,
        operations: [
          {
            id: "op-3d-b-1",
            type: "ACQUIRE_LOCK",
            resourceId: "lock-b",
            description: "Thread B acquires Lock B",
            duration: 1,
          },
          {
            id: "op-3d-b-2",
            type: "ACQUIRE_LOCK",
            resourceId: "lock-c",
            description: "Thread B requests Lock C (blocks, held by Thread C)",
            duration: 1,
          },
          {
            id: "op-3d-b-3",
            type: "COMPUTE",
            description: "Thread B executes work",
            duration: 1,
          },
          {
            id: "op-3d-b-4",
            type: "RELEASE_LOCK",
            resourceId: "lock-c",
            description: "Thread B releases Lock C",
            duration: 1,
          },
          {
            id: "op-3d-b-5",
            type: "RELEASE_LOCK",
            resourceId: "lock-b",
            description: "Thread B releases Lock B",
            duration: 1,
          },
        ],
      },
      {
        id: "thread-c",
        name: "Thread C",
        priority: 1,
        state: "READY",
        currentOperationIndex: 0,
        heldLocks: [],
        waitingReason: null,
        operations: [
          {
            id: "op-3d-c-1",
            type: "ACQUIRE_LOCK",
            resourceId: "lock-c",
            description: "Thread C acquires Lock C",
            duration: 1,
          },
          {
            id: "op-3d-c-2",
            type: "ACQUIRE_LOCK",
            resourceId: "lock-a",
            description: "Thread C requests Lock A (blocks, held by Thread A)",
            duration: 1,
          },
          {
            id: "op-3d-c-3",
            type: "COMPUTE",
            description: "Thread C executes work",
            duration: 1,
          },
          {
            id: "op-3d-c-4",
            type: "RELEASE_LOCK",
            resourceId: "lock-a",
            description: "Thread C releases Lock A",
            duration: 1,
          },
          {
            id: "op-3d-c-5",
            type: "RELEASE_LOCK",
            resourceId: "lock-c",
            description: "Thread C releases Lock C",
            duration: 1,
          },
        ],
      },
    ],
  };
}

/**
 * Builds an arbitrary custom scenario from user selections
 */
function createCustomScenario(
  threadCount: number,
  t1L1: string,
  t1L2: string,
  t2L1: string,
  t2L2: string,
  t3L1: string,
  t3L2: string
): Scenario {
  const locksNeeded = new Set<string>();
  [t1L1, t1L2, t2L1, t2L2].forEach((l) => {
    if (l && l !== "none") locksNeeded.add(l);
  });
  if (threadCount === 3) {
    [t3L1, t3L2].forEach((l) => {
      if (l && l !== "none") locksNeeded.add(l);
    });
  }

  const lockList: LockDefinition[] = Array.from(locksNeeded).map((id) => ({
    id,
    name: id === "lock-a" ? "Lock A" : id === "lock-b" ? "Lock B" : "Lock C",
    ownerThreadId: null,
    waitingQueue: [],
  }));

  const buildOps = (tid: string, tname: string, l1: string, l2: string) => {
    const ops = [];
    let opIndex = 1;
    if (l1 && l1 !== "none") {
      ops.push({
        id: `op-${tid}-${opIndex++}`,
        type: "ACQUIRE_LOCK" as const,
        resourceId: l1,
        description: `${tname} acquires ${l1 === "lock-a" ? "Lock A" : l1 === "lock-b" ? "Lock B" : "Lock C"}`,
        duration: 1,
      });
    }
    if (l2 && l2 !== "none") {
      ops.push({
        id: `op-${tid}-${opIndex++}`,
        type: "ACQUIRE_LOCK" as const,
        resourceId: l2,
        description: `${tname} requests ${l2 === "lock-a" ? "Lock A" : l2 === "lock-b" ? "Lock B" : "Lock C"}`,
        duration: 1,
      });
    }
    ops.push({
      id: `op-${tid}-${opIndex++}`,
      type: "COMPUTE" as const,
      description: `${tname} enters critical section and computes`,
      duration: 1,
    });
    if (l2 && l2 !== "none") {
      ops.push({
        id: `op-${tid}-${opIndex++}`,
        type: "RELEASE_LOCK" as const,
        resourceId: l2,
        description: `${tname} releases ${l2 === "lock-a" ? "Lock A" : l2 === "lock-b" ? "Lock B" : "Lock C"}`,
        duration: 1,
      });
    }
    if (l1 && l1 !== "none") {
      ops.push({
        id: `op-${tid}-${opIndex++}`,
        type: "RELEASE_LOCK" as const,
        resourceId: l1,
        description: `${tname} releases ${l1 === "lock-a" ? "Lock A" : l1 === "lock-b" ? "Lock B" : "Lock C"}`,
        duration: 1,
      });
    }
    return ops;
  };

  const threads = [
    {
      id: "thread-a",
      name: "Thread A",
      priority: 1,
      state: "READY" as const,
      currentOperationIndex: 0,
      heldLocks: [],
      waitingReason: null,
      operations: buildOps("thread-a", "Thread A", t1L1, t1L2),
    },
    {
      id: "thread-b",
      name: "Thread B",
      priority: 1,
      state: "READY" as const,
      currentOperationIndex: 0,
      heldLocks: [],
      waitingReason: null,
      operations: buildOps("thread-b", "Thread B", t2L1, t2L2),
    },
  ];

  if (threadCount === 3) {
    threads.push({
      id: "thread-c",
      name: "Thread C",
      priority: 1,
      state: "READY" as const,
      currentOperationIndex: 0,
      heldLocks: [],
      waitingReason: null,
      operations: buildOps("thread-c", "Thread C", t3L1, t3L2),
    });
  }

  return {
    id: "scenario-custom-deadlock",
    name: `Custom System (${threadCount} Threads, ${lockList.length} Locks)`,
    description: "User-configured concurrency workload and lock acquisition sequence.",
    schedulingPolicy: "ROUND_ROBIN",
    timeQuantum: 1,
    resources: [],
    sharedVariables: [],
    semaphores: [],
    locks: lockList,
    threads,
  };
}

type PresetMode = "two-thread-deadlock" | "safe-hierarchical" | "three-thread-deadlock" | "custom";

export default function DeadlockAnalyzerPage() {
  const [selectedPreset, setSelectedPreset] = useState<PresetMode>("two-thread-deadlock");
  const [currentScenario, setCurrentScenario] = useState<Scenario>(deadlockScenario);
  const [snapshot, setSnapshot] = useState(() => createInitialSnapshot(deadlockScenario));

  // Custom Builder Form State
  const [customThreads, setCustomThreads] = useState<number>(2);
  const [t1L1, setT1L1] = useState<string>("lock-a");
  const [t1L2, setT1L2] = useState<string>("lock-b");
  const [t2L1, setT2L1] = useState<string>("lock-b");
  const [t2L2, setT2L2] = useState<string>("lock-a");
  const [t3L1, setT3L1] = useState<string>("lock-c");
  const [t3L2, setT3L2] = useState<string>("lock-a");

  // Switch presets
  const handleSelectPreset = (mode: PresetMode) => {
    setSelectedPreset(mode);
    let newScenario: Scenario;
    if (mode === "two-thread-deadlock") {
      newScenario = deadlockScenario;
    } else if (mode === "safe-hierarchical") {
      newScenario = createSafeHierarchicalScenario();
    } else if (mode === "three-thread-deadlock") {
      newScenario = createThreeThreadDeadlockScenario();
    } else {
      newScenario = createCustomScenario(
        customThreads,
        t1L1,
        t1L2,
        t2L1,
        t2L2,
        t3L1,
        t3L2
      );
    }
    setCurrentScenario(newScenario);
    setSnapshot(createInitialSnapshot(newScenario));
  };

  const handleApplyCustom = () => {
    const newScenario = createCustomScenario(
      customThreads,
      t1L1,
      t1L2,
      t2L1,
      t2L2,
      t3L1,
      t3L2
    );
    setSelectedPreset("custom");
    setCurrentScenario(newScenario);
    setSnapshot(createInitialSnapshot(newScenario));
  };

  const handleStep = () => {
    if (snapshot.status === "DEADLOCKED" || snapshot.status === "COMPLETED") {
      return;
    }
    setSnapshot((prev) => stepSimulation(prev));
  };

  const handleFastForward = () => {
    let current = createInitialSnapshot(currentScenario);
    for (let i = 0; i < 24; i++) {
      if (current.status === "DEADLOCKED" || current.status === "COMPLETED") break;
      current = stepSimulation(current);
    }
    setSnapshot(current);
  };

  const handleReset = () => {
    setSnapshot(createInitialSnapshot(currentScenario));
  };

  const diagnostics = analyzeSimulation(snapshot);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Breadcrumb & Header */}
        <div className="border-b border-slate-200 pb-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-2">
            <Link href="/" className="hover:text-slate-800 transition-colors">
              Overview
            </Link>
            <span>/</span>
            <span className="font-semibold text-slate-800">Deadlock Analyzer</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                Deadlock Analyzer & Graph Explorer
              </h1>
              <p className="text-sm sm:text-base text-slate-600 mt-1 max-w-3xl">
                Inspect mutual exclusion contention, construct dynamic Wait-For Graphs, and verify Coffman conditions across custom system workloads in real time.
              </p>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
              <Link
                href="/simulation?scenario=scenario-two-thread-deadlock"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors shadow-xs"
              >
                <PlayCircleIcon size={16} className="text-white" />
                <span>Open in Simulation Lab</span>
              </Link>
            </div>
          </div>
        </div>

        {/* System & Workload Definition Card */}
        <div className="lab-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                System Workload & Concurrency Model
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Choose a canonical Operating Systems synchronization preset or configure your own custom thread-lock ordering.
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 border border-slate-200 self-start sm:self-auto">
              Current: {currentScenario.name}
            </span>
          </div>

          {/* Preset Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => handleSelectPreset("two-thread-deadlock")}
              className={`text-left p-3 rounded-lg border text-xs transition-all ${
                selectedPreset === "two-thread-deadlock"
                  ? "bg-rose-50 border-rose-300 ring-2 ring-rose-500/20 shadow-xs"
                  : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                <span>2-Thread Deadlock</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                Inverted ordering: Thread A (A → B) vs Thread B (B → A). Circular wait at T = 4.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleSelectPreset("safe-hierarchical")}
              className={`text-left p-3 rounded-lg border text-xs transition-all ${
                selectedPreset === "safe-hierarchical"
                  ? "bg-emerald-50 border-emerald-300 ring-2 ring-emerald-500/20 shadow-xs"
                  : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Safe Lock Ordering</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                Hierarchical (Lock A before Lock B for both). Thread B waits cleanly; no cycle forms.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleSelectPreset("three-thread-deadlock")}
              className={`text-left p-3 rounded-lg border text-xs transition-all ${
                selectedPreset === "three-thread-deadlock"
                  ? "bg-rose-50 border-rose-300 ring-2 ring-rose-500/20 shadow-xs"
                  : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                <span>3-Thread Ring Deadlock</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                3-way cycle: Ta (A → B), Tb (B → C), Tc (C → A). Triangle Wait-For Graph.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSelectedPreset("custom")}
              className={`text-left p-3 rounded-lg border text-xs transition-all ${
                selectedPreset === "custom"
                  ? "bg-blue-50 border-blue-300 ring-2 ring-blue-500/20 shadow-xs"
                  : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                <span>Custom System Builder</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                Define your own threads, locks, and acquisition sequences to test any arbitrary system.
              </p>
            </button>
          </div>

          {/* Custom System Builder Configuration Form */}
          {selectedPreset === "custom" && (
            <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Interactive Lock Acquisition Sequence Designer
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-medium text-slate-600">Thread Count:</span>
                  <select
                    value={customThreads}
                    onChange={(e) => setCustomThreads(Number(e.target.value))}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-2xs focus:border-blue-500 focus:outline-none"
                  >
                    <option value={2}>2 Threads</option>
                    <option value={3}>3 Threads</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {/* Thread A Config */}
                <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-2">
                  <div className="text-xs font-bold text-slate-800 flex items-center justify-between">
                    <span>Thread A</span>
                    <span className="text-[10px] text-slate-400 font-mono">ID: thread-a</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="text-[11px] text-slate-500 block mb-1">1st Lock Request</label>
                      <select
                        value={t1L1}
                        onChange={(e) => setT1L1(e.target.value)}
                        className="w-full rounded border border-slate-300 bg-white p-1 text-xs font-medium"
                      >
                        <option value="lock-a">Lock A</option>
                        <option value="lock-b">Lock B</option>
                        <option value="lock-c">Lock C</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-500 block mb-1">2nd Lock Request</label>
                      <select
                        value={t1L2}
                        onChange={(e) => setT1L2(e.target.value)}
                        className="w-full rounded border border-slate-300 bg-white p-1 text-xs font-medium"
                      >
                        <option value="lock-b">Lock B</option>
                        <option value="lock-a">Lock A</option>
                        <option value="lock-c">Lock C</option>
                        <option value="none">None (Single Lock)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Thread B Config */}
                <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-2">
                  <div className="text-xs font-bold text-slate-800 flex items-center justify-between">
                    <span>Thread B</span>
                    <span className="text-[10px] text-slate-400 font-mono">ID: thread-b</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="text-[11px] text-slate-500 block mb-1">1st Lock Request</label>
                      <select
                        value={t2L1}
                        onChange={(e) => setT2L1(e.target.value)}
                        className="w-full rounded border border-slate-300 bg-white p-1 text-xs font-medium"
                      >
                        <option value="lock-b">Lock B</option>
                        <option value="lock-a">Lock A</option>
                        <option value="lock-c">Lock C</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-500 block mb-1">2nd Lock Request</label>
                      <select
                        value={t2L2}
                        onChange={(e) => setT2L2(e.target.value)}
                        className="w-full rounded border border-slate-300 bg-white p-1 text-xs font-medium"
                      >
                        <option value="lock-a">Lock A</option>
                        <option value="lock-b">Lock B</option>
                        <option value="lock-c">Lock C</option>
                        <option value="none">None (Single Lock)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Thread C Config (if 3 threads) */}
                {customThreads === 3 && (
                  <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-2">
                    <div className="text-xs font-bold text-slate-800 flex items-center justify-between">
                      <span>Thread C</span>
                      <span className="text-[10px] text-slate-400 font-mono">ID: thread-c</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <label className="text-[11px] text-slate-500 block mb-1">1st Lock Request</label>
                        <select
                          value={t3L1}
                          onChange={(e) => setT3L1(e.target.value)}
                          className="w-full rounded border border-slate-300 bg-white p-1 text-xs font-medium"
                        >
                          <option value="lock-c">Lock C</option>
                          <option value="lock-a">Lock A</option>
                          <option value="lock-b">Lock B</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-500 block mb-1">2nd Lock Request</label>
                        <select
                          value={t3L2}
                          onChange={(e) => setT3L2(e.target.value)}
                          className="w-full rounded border border-slate-300 bg-white p-1 text-xs font-medium"
                        >
                          <option value="lock-a">Lock A</option>
                          <option value="lock-b">Lock B</option>
                          <option value="lock-c">Lock C</option>
                          <option value="none">None (Single Lock)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleApplyCustom}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-colors shadow-2xs"
                >
                  Apply & Initialize Custom System
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Controls Bar */}
        <div className="lab-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleStep}
              disabled={snapshot.status === "DEADLOCKED" || snapshot.status === "COMPLETED"}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-all border shadow-2xs ${
                snapshot.status === "DEADLOCKED" || snapshot.status === "COMPLETED"
                  ? "bg-slate-50 text-slate-300 border-slate-200 cursor-not-allowed"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50 hover:border-slate-400"
              }`}
            >
              <StepForwardIcon
                size={14}
                className={
                  snapshot.status === "DEADLOCKED" || snapshot.status === "COMPLETED"
                    ? "text-slate-300"
                    : "text-slate-700"
                }
              />
              <span>Step Instruction</span>
            </button>

            <button
              type="button"
              onClick={handleFastForward}
              disabled={snapshot.status === "DEADLOCKED" || snapshot.status === "COMPLETED"}
              className="inline-flex items-center gap-2 rounded-lg bg-rose-50 border border-rose-200 px-4 py-2 text-xs sm:text-sm font-bold text-rose-700 hover:bg-rose-100 hover:border-rose-300 transition-all shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>Jump to Deadlock / Complete</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:border-slate-400 transition-all shadow-2xs"
            >
              <RotateCcwIcon size={14} className="text-slate-600" />
              <span>Reset</span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs sm:text-sm font-mono">
            <span className="text-slate-500 font-medium">Logical Clock:</span>
            <span className="font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
              T = {snapshot.logicalTime}
            </span>
            <span
              className={`px-2.5 py-1 rounded-md font-bold border ${
                snapshot.status === "DEADLOCKED"
                  ? "bg-rose-100 text-rose-800 border-rose-300"
                  : snapshot.status === "COMPLETED"
                  ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                  : "bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              {snapshot.status}
            </span>
          </div>
        </div>

        {/* Deadlock Alert Banner */}
        {diagnostics.isDeadlocked && (
          <div className="rounded-xl border border-rose-300 bg-rose-50/80 p-5 shadow-xs flex items-start gap-4">
            <div className="p-2.5 rounded-xl bg-rose-100 text-rose-700 shrink-0">
              <ShieldAlertIcon size={24} />
            </div>
            <div className="space-y-1.5 flex-1">
              <div className="text-sm font-bold uppercase tracking-wider text-rose-900">
                Formal Deadlock Identified: {diagnostics.summary}
              </div>
              <p className="text-sm text-rose-800 leading-relaxed">
                {diagnostics.explanation}
              </p>
              <div className="text-xs text-slate-800 pt-2 border-t border-rose-200/80 font-sans">
                <strong className="font-bold text-rose-900">Mitigation Strategy:</strong> {diagnostics.suggestedTechnique}
              </div>
            </div>
          </div>
        )}

        {/* Safe Completion Banner */}
        {snapshot.status === "COMPLETED" && !diagnostics.isDeadlocked && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50/80 p-5 shadow-xs flex items-start gap-4">
            <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
              <CheckCircleIcon size={24} />
            </div>
            <div className="space-y-1.5 flex-1">
              <div className="text-sm font-bold uppercase tracking-wider text-emerald-900">
                System Executed Safely (Zero Deadlock)
              </div>
              <p className="text-sm text-emerald-800 leading-relaxed">
                All threads acquired their requested mutex locks in adherence to lock ordering constraints, entered their critical sections, and released resources cleanly. No circular wait cycle formed.
              </p>
            </div>
          </div>
        )}

        {/* Wait-For Graph Live Visualization */}
        <section aria-labelledby="graph-section">
          <WaitForGraph snapshot={snapshot} />
        </section>

        {/* Mutex Resources & Coffman Conditions Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ResourceMonitor snapshot={snapshot} />

          <div className="lab-card p-5 space-y-4">
            <div className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 pb-2 border-b border-slate-100">
              <CheckCircleIcon size={16} className="text-blue-600" />
              <span>Coffman Conditions Checklist</span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                <span className="font-medium text-slate-800">1. Mutual Exclusion (Non-shareable locks)</span>
                <span className="font-mono text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  SATISFIED
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                <span className="font-medium text-slate-800">2. Hold and Wait (Holding while requesting)</span>
                <span className="font-mono text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  {snapshot.threads.some((t) => t.heldLocks.length > 0)
                    ? "SATISFIED"
                    : "PENDING"}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                <span className="font-medium text-slate-800">3. No Preemption (Locks held until voluntary release)</span>
                <span className="font-mono text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  SATISFIED
                </span>
              </div>
              <div
                className={`flex items-center justify-between p-3 rounded-lg border ${
                  diagnostics.isDeadlocked
                    ? "bg-rose-50 border-rose-300 text-rose-900 font-bold"
                    : "bg-slate-50 border-slate-200/80 text-slate-600"
                }`}
              >
                <span className="font-medium">4. Circular Wait (Closed loop dependency)</span>
                <span className="font-mono font-bold">
                  {diagnostics.isDeadlocked ? (
                    <span className="bg-rose-100 text-rose-800 px-2 py-0.5 rounded border border-rose-300">
                      DETECTED (CYCLE)
                    </span>
                  ) : (
                    <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                      NONE
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Thread State Monitor */}
        <section aria-labelledby="thread-state-section">
          <ThreadStateTable snapshot={snapshot} />
        </section>
      </div>
    </DashboardLayout>
  );
}
