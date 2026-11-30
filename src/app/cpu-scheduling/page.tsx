"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { DashboardLayout } from "@/components/DashboardLayout";
import {
  ProcessInput,
  CPUSchedulingAlgorithmType,
  CPUSchedulingResult,
  CPUSchedulingComparison,
  defaultProcessDataset,
  runCPUScheduling,
  compareAllAlgorithms,
  validateProcessInputs,
} from "@/lib/cpu-scheduling";
import { RotateCcwIcon } from "@/components/icons";

// Stable color map for processes on the Gantt chart
const PROCESS_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  P1: { bg: "bg-blue-500", border: "border-blue-600", text: "text-white" },
  P2: { bg: "bg-emerald-500", border: "border-emerald-600", text: "text-white" },
  P3: { bg: "bg-indigo-500", border: "border-indigo-600", text: "text-white" },
  P4: { bg: "bg-amber-500", border: "border-amber-600", text: "text-white" },
  P5: { bg: "bg-purple-500", border: "border-purple-600", text: "text-white" },
  P6: { bg: "bg-teal-500", border: "border-teal-600", text: "text-white" },
  P7: { bg: "bg-rose-500", border: "border-rose-600", text: "text-white" },
  P8: { bg: "bg-cyan-500", border: "border-cyan-600", text: "text-white" },
};

function getProcessColor(processId: string | null) {
  if (processId === null) {
    return { bg: "bg-slate-200", border: "border-slate-300", text: "text-slate-600" };
  }
  return (
    PROCESS_COLORS[processId] ?? {
      bg: "bg-sky-500",
      border: "border-sky-600",
      text: "text-white",
    }
  );
}

export default function CPUSchedulingPage() {
  const [processes, setProcesses] = useState<ProcessInput[]>(() =>
    structuredClone(defaultProcessDataset)
  );

  const [selectedAlgo, setSelectedAlgo] = useState<"FCFS" | "SJF" | "SRTF" | "PRIORITY" | "ROUND_ROBIN">("FCFS");
  const [priorityPreemptive, setPriorityPreemptive] = useState<boolean>(false);
  const [timeQuantum, setTimeQuantum] = useState<number>(2);
  const [showComparison, setShowComparison] = useState<boolean>(false);

  // Resolved algorithm enum
  const effectiveAlgo: CPUSchedulingAlgorithmType = useMemo(() => {
    if (selectedAlgo === "PRIORITY") {
      return priorityPreemptive ? "PRIORITY_PREEMPTIVE" : "PRIORITY_NON_PREEMPTIVE";
    }
    return selectedAlgo;
  }, [selectedAlgo, priorityPreemptive]);

  // Validation
  const validationErrors = useMemo(() => {
    return validateProcessInputs(processes, selectedAlgo === "ROUND_ROBIN" ? timeQuantum : undefined);
  }, [processes, selectedAlgo, timeQuantum]);

  // Execute scheduling
  const executionResult: CPUSchedulingResult | null = useMemo(() => {
    if (validationErrors.length > 0) return null;
    try {
      return runCPUScheduling(effectiveAlgo, processes, timeQuantum);
    } catch {
      return null;
    }
  }, [effectiveAlgo, processes, timeQuantum, validationErrors]);

  // Comparison across all algorithms
  const comparisonResult: CPUSchedulingComparison | null = useMemo(() => {
    if (!showComparison || validationErrors.length > 0) return null;
    try {
      return compareAllAlgorithms(processes, timeQuantum);
    } catch {
      return null;
    }
  }, [showComparison, processes, timeQuantum, validationErrors]);

  // Handlers for modifying process table
  const handleAddProcess = () => {
    const nextIndex = processes.length + 1;
    const newProcess: ProcessInput = {
      id: `P${nextIndex}`,
      arrivalTime: processes.length > 0 ? Math.max(...processes.map((p) => p.arrivalTime)) + 1 : 0,
      burstTime: 4,
      priority: nextIndex,
    };
    setProcesses([...processes, newProcess]);
  };

  const handleRemoveProcess = (id: string) => {
    if (processes.length <= 1) return;
    setProcesses(processes.filter((p) => p.id !== id));
  };

  const handleUpdateProcess = (index: number, field: keyof ProcessInput, value: string) => {
    const next = [...processes];
    if (field === "id") {
      next[index].id = value;
    } else {
      const num = Number(value);
      next[index][field] = isNaN(num) ? 0 : num;
    }
    setProcesses(next);
  };

  const handleRestoreSample = () => {
    setProcesses(structuredClone(defaultProcessDataset));
    setTimeQuantum(2);
    setPriorityPreemptive(false);
  };

  const handleReset = () => {
    setProcesses([
      { id: "P1", arrivalTime: 0, burstTime: 4, priority: 1 },
      { id: "P2", arrivalTime: 1, burstTime: 3, priority: 2 },
    ]);
  };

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
            <span className="font-semibold text-slate-800">CPU Scheduling</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                CPU Process Scheduling Laboratory
              </h1>
              <p className="text-sm sm:text-base text-slate-600 mt-1 max-w-3xl">
                Simulate and evaluate FCFS, Shortest Job First, SRTF, Priority Scheduling, and Round Robin. Analyze Gantt charts, turnaround times, and waiting latencies.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRestoreSample}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
              >
                <RotateCcwIcon size={14} className="text-slate-500" />
                <span>Restore Sample Data</span>
              </button>
            </div>
          </div>
        </div>

        {/* Algorithm Selection & Configuration Bar */}
        <div className="lab-card p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Algorithm Selector Buttons */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                Scheduling Algorithm
              </label>
              <div className="inline-flex flex-wrap rounded-lg bg-slate-100 p-1 border border-slate-200">
                {(
                  [
                    { id: "FCFS", label: "FCFS" },
                    { id: "SJF", label: "SJF (Non-Preemptive)" },
                    { id: "SRTF", label: "SRTF (Preemptive)" },
                    { id: "PRIORITY", label: "Priority" },
                    { id: "ROUND_ROBIN", label: "Round Robin" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedAlgo(tab.id)}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all ${
                      selectedAlgo === tab.id
                        ? "bg-white text-blue-700 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Algorithm-Specific Settings */}
            <div className="flex flex-wrap items-center gap-4">
              {selectedAlgo === "ROUND_ROBIN" && (
                <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-1.5">
                  <label htmlFor="quantum-input" className="text-xs font-bold text-blue-900">
                    Time Quantum:
                  </label>
                  <input
                    id="quantum-input"
                    type="number"
                    min="1"
                    max="100"
                    value={timeQuantum}
                    onChange={(e) => setTimeQuantum(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-16 rounded border border-blue-300 bg-white px-2 py-0.5 text-xs font-semibold text-center text-blue-900 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                  />
                  <span className="text-xs text-blue-700">clock ticks</span>
                </div>
              )}

              {selectedAlgo === "PRIORITY" && (
                <div className="flex items-center gap-2 bg-purple-50 border border-purple-200 rounded-lg px-3 py-1.5">
                  <span className="text-xs font-bold text-purple-900">Preemption Mode:</span>
                  <div className="inline-flex rounded border border-purple-300 bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setPriorityPreemptive(false)}
                      className={`px-2.5 py-1 text-xs font-medium rounded ${
                        !priorityPreemptive
                          ? "bg-purple-600 text-white font-semibold shadow-2xs"
                          : "text-purple-700 hover:bg-purple-50"
                      }`}
                    >
                      Non-Preemptive
                    </button>
                    <button
                      type="button"
                      onClick={() => setPriorityPreemptive(true)}
                      className={`px-2.5 py-1 text-xs font-medium rounded ${
                        priorityPreemptive
                          ? "bg-purple-600 text-white font-semibold shadow-2xs"
                          : "text-purple-700 hover:bg-purple-50"
                      }`}
                    >
                      Preemptive
                    </button>
                  </div>
                  <span className="text-2xs text-purple-600 italic">
                    (Lower number = Higher priority)
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowComparison(!showComparison)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold border transition-all ${
                  showComparison
                    ? "bg-blue-600 text-white border-blue-700 shadow-xs"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span>{showComparison ? "Hide Comparison" : "Compare All Algorithms"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Validation Errors Alert */}
        {validationErrors.length > 0 && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-rose-800 mb-1">
              Input Validation Errors:
            </h4>
            <ul className="list-disc list-inside text-xs text-rose-700 space-y-0.5">
              {validationErrors.map((err, i) => (
                <li key={i}>{err.message}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Grid: Process Input Table (Left) & Performance Telemetry (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Process Input Table */}
          <div className="lg:col-span-7 lab-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  Process Workload Definition
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure arrival times, CPU burst requirements, and priorities (Lower # = Higher Priority).
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddProcess}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors shadow-2xs"
              >
                <span>+ Add Process</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <th className="py-2.5 px-3 font-semibold">Process ID</th>
                    <th className="py-2.5 px-3 font-semibold">Arrival Time (AT)</th>
                    <th className="py-2.5 px-3 font-semibold">Burst Time (BT)</th>
                    <th className="py-2.5 px-3 font-semibold">Priority</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
                  {processes.map((proc, index) => {
                    const color = getProcessColor(proc.id);
                    return (
                      <tr key={proc.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-2">
                            <span className={`inline-block h-2.5 w-2.5 rounded-full ${color.bg}`} />
                            <input
                              type="text"
                              value={proc.id}
                              onChange={(e) => handleUpdateProcess(index, "id", e.target.value)}
                              className="w-16 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                            />
                          </div>
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            min="0"
                            value={proc.arrivalTime}
                            onChange={(e) => handleUpdateProcess(index, "arrivalTime", e.target.value)}
                            className="w-20 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                          />
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            min="1"
                            value={proc.burstTime}
                            onChange={(e) => handleUpdateProcess(index, "burstTime", e.target.value)}
                            className="w-20 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                          />
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            value={proc.priority}
                            onChange={(e) => handleUpdateProcess(index, "priority", e.target.value)}
                            className="w-20 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                          />
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveProcess(proc.id)}
                            disabled={processes.length <= 1}
                            className={`text-2xs font-semibold px-2 py-1 rounded transition-colors ${
                              processes.length <= 1
                                ? "text-slate-300 cursor-not-allowed"
                                : "text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            }`}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-2xs text-slate-500">
                Total Processes: {processes.length} | Total Workload:{" "}
                {processes.reduce((sum, p) => sum + p.burstTime, 0)} CPU ticks
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="text-2xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
              >
                Reset to Minimal Workload
              </button>
            </div>
          </div>

          {/* Performance Summary Metrics Card */}
          <div className="lg:col-span-5 space-y-4">
            <div className="lab-card p-5 space-y-4">
              <div className="border-b border-slate-200 pb-3">
                <span className="text-2xs font-bold uppercase tracking-wider text-blue-600">
                  Telemetry Summary
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  {executionResult?.algorithmName ?? "Algorithm Telemetry"}
                </h3>
              </div>

              {executionResult ? (
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="p-3.5 rounded-lg bg-blue-50/70 border border-blue-100">
                    <span className="text-2xs font-semibold text-blue-700 uppercase tracking-wider block">
                      Avg Waiting Time
                    </span>
                    <span className="text-xl font-extrabold text-blue-900 font-mono mt-0.5 block">
                      {executionResult.metrics.averageWaitingTime}
                      <span className="text-xs font-normal text-blue-600 ml-1">ticks</span>
                    </span>
                  </div>

                  <div className="p-3.5 rounded-lg bg-emerald-50/70 border border-emerald-100">
                    <span className="text-2xs font-semibold text-emerald-700 uppercase tracking-wider block">
                      Avg Turnaround Time
                    </span>
                    <span className="text-xl font-extrabold text-emerald-900 font-mono mt-0.5 block">
                      {executionResult.metrics.averageTurnaroundTime}
                      <span className="text-xs font-normal text-emerald-600 ml-1">ticks</span>
                    </span>
                  </div>

                  <div className="p-3.5 rounded-lg bg-purple-50/70 border border-purple-100">
                    <span className="text-2xs font-semibold text-purple-700 uppercase tracking-wider block">
                      Avg Response Time
                    </span>
                    <span className="text-xl font-extrabold text-purple-900 font-mono mt-0.5 block">
                      {executionResult.metrics.averageResponseTime}
                      <span className="text-xs font-normal text-purple-600 ml-1">ticks</span>
                    </span>
                  </div>

                  <div className="p-3.5 rounded-lg bg-slate-100/80 border border-slate-200">
                    <span className="text-2xs font-semibold text-slate-600 uppercase tracking-wider block">
                      Context Switches
                    </span>
                    <span className="text-xl font-extrabold text-slate-800 font-mono mt-0.5 block">
                      {executionResult.metrics.contextSwitches}
                    </span>
                  </div>

                  <div className="col-span-2 p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs font-medium text-slate-700">
                    <span>
                      Total Time:{" "}
                      <strong className="font-mono text-slate-900">
                        {executionResult.metrics.totalExecutionTime} ticks
                      </strong>
                    </span>
                    <span>
                      CPU Utilization:{" "}
                      <strong className="font-mono text-slate-900">
                        {executionResult.metrics.cpuUtilization}%
                      </strong>
                    </span>
                    <span>
                      Idle Ticks:{" "}
                      <strong className="font-mono text-slate-900">
                        {executionResult.metrics.cpuIdleTime}
                      </strong>
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-400">
                  Resolve input validation errors to compute metrics.
                </div>
              )}
            </div>

            {/* Formula Legend */}
            <div className="lab-card p-4 bg-slate-50/60 text-2xs text-slate-600 space-y-1 border border-slate-200">
              <span className="font-bold uppercase tracking-wider text-slate-700 block mb-1">
                Metric Equations:
              </span>
              <p>• <strong>Turnaround Time (TAT)</strong> = Completion Time (CT) − Arrival Time (AT)</p>
              <p>• <strong>Waiting Time (WT)</strong> = Turnaround Time (TAT) − Burst Time (BT)</p>
              <p>• <strong>Response Time (RT)</strong> = First CPU Dispatch Time − Arrival Time (AT)</p>
            </div>
          </div>
        </div>

        {/* Gantt Chart Execution Timeline */}
        {executionResult && (
          <div className="lab-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  Gantt Chart Execution Timeline
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Visual representation of CPU allocation and process execution segments over logical time.
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200">
                Total Time: {executionResult.metrics.totalExecutionTime} ticks
              </span>
            </div>

            {/* Timeline Blocks */}
            <div className="overflow-x-auto pb-3">
              <div className="min-w-[650px] space-y-2">
                {/* Visual Bar */}
                <div className="flex h-12 w-full rounded-lg overflow-hidden border border-slate-300 shadow-xs">
                  {executionResult.ganttChart.map((seg, idx) => {
                    const duration = seg.endTime - seg.startTime;
                    const totalTime = executionResult.metrics.totalExecutionTime || 1;
                    const widthPercent = (duration / totalTime) * 100;
                    const color = getProcessColor(seg.processId);

                    return (
                      <div
                        key={idx}
                        style={{ width: `${widthPercent}%` }}
                        className={`${color.bg} ${color.text} flex flex-col items-center justify-center border-r border-white/20 relative group transition-all`}
                        title={`[${seg.startTime} → ${seg.endTime}] ${
                          seg.processId ? `Process ${seg.processId}` : "CPU Idle"
                        } (${duration} ticks)`}
                      >
                        <span className="text-xs font-bold truncate px-1">
                          {seg.processId ?? "IDLE"}
                        </span>
                        <span className="text-2xs opacity-80">{duration}t</span>
                      </div>
                    );
                  })}
                </div>

                {/* Time Axis Markers */}
                <div className="flex w-full text-2xs font-mono text-slate-500 justify-between px-0.5">
                  <span>0</span>
                  {executionResult.ganttChart.map((seg, idx) => {
                    const totalTime = executionResult.metrics.totalExecutionTime || 1;
                    const leftPercent = (seg.endTime / totalTime) * 100;
                    return (
                      <span
                        key={idx}
                        style={{ left: `${leftPercent}%` }}
                        className="font-semibold text-slate-700"
                      >
                        {seg.endTime}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Detailed Process Results Table */}
        {executionResult && (
          <div className="lab-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  Process Performance Telemetry Table
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Calculated execution milestones and response metrics for each simulated process.
                </p>
              </div>
              <span className="text-xs font-medium text-slate-500">
                Sorted by Process Order
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-sans">
                    <th className="py-2.5 px-3 font-semibold">Process ID</th>
                    <th className="py-2.5 px-3 font-semibold">Arrival Time (AT)</th>
                    <th className="py-2.5 px-3 font-semibold">Burst Time (BT)</th>
                    <th className="py-2.5 px-3 font-semibold">Priority</th>
                    <th className="py-2.5 px-3 font-semibold text-blue-700">Completion Time (CT)</th>
                    <th className="py-2.5 px-3 font-semibold text-emerald-700">Turnaround Time (TAT)</th>
                    <th className="py-2.5 px-3 font-semibold text-purple-700">Waiting Time (WT)</th>
                    <th className="py-2.5 px-3 font-semibold text-amber-700">Response Time (RT)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {executionResult.processResults.map((res) => {
                    const color = getProcessColor(res.id);
                    return (
                      <tr key={res.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2.5 px-3 font-bold font-sans">
                          <div className="flex items-center gap-2">
                            <span className={`inline-block h-2 w-2 rounded-full ${color.bg}`} />
                            <span>{res.id}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">{res.arrivalTime}</td>
                        <td className="py-2.5 px-3">{res.burstTime}</td>
                        <td className="py-2.5 px-3">{res.priority}</td>
                        <td className="py-2.5 px-3 font-bold text-blue-900 bg-blue-50/40">
                          {res.completionTime}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-emerald-900 bg-emerald-50/40">
                          {res.turnaroundTime}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-purple-900 bg-purple-50/40">
                          {res.waitingTime}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-amber-900 bg-amber-50/40">
                          {res.responseTime}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold text-slate-900">
                    <td className="py-3 px-3 font-sans" colSpan={4}>
                      Averages
                    </td>
                    <td className="py-3 px-3 font-sans text-slate-400">—</td>
                    <td className="py-3 px-3 text-emerald-800">
                      {executionResult.metrics.averageTurnaroundTime}
                    </td>
                    <td className="py-3 px-3 text-purple-800">
                      {executionResult.metrics.averageWaitingTime}
                    </td>
                    <td className="py-3 px-3 text-amber-800">
                      {executionResult.metrics.averageResponseTime}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* Algorithm Comparison Card */}
        {showComparison && comparisonResult && (
          <div className="lab-card p-5 space-y-5 border-blue-200 bg-blue-50/20">
            <div className="border-b border-blue-100 pb-3">
              <span className="text-2xs font-bold uppercase tracking-wider text-blue-600">
                Comparative Analytics
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-0.5">
                Algorithm Performance Comparison (Same Workload)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Side-by-side evaluation of average waiting time, turnaround time, response time, and context switch overhead.
              </p>
            </div>

            {/* Winner Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-lg bg-white border border-slate-200 shadow-2xs">
                <span className="text-2xs font-bold uppercase tracking-wider text-purple-600 block">
                  Best Waiting Time
                </span>
                <span className="text-sm font-extrabold text-slate-900 block mt-1">
                  {comparisonResult.bestWaitingTimeAlgorithm}
                </span>
              </div>
              <div className="p-3.5 rounded-lg bg-white border border-slate-200 shadow-2xs">
                <span className="text-2xs font-bold uppercase tracking-wider text-emerald-600 block">
                  Best Turnaround Time
                </span>
                <span className="text-sm font-extrabold text-slate-900 block mt-1">
                  {comparisonResult.bestTurnaroundTimeAlgorithm}
                </span>
              </div>
              <div className="p-3.5 rounded-lg bg-white border border-slate-200 shadow-2xs">
                <span className="text-2xs font-bold uppercase tracking-wider text-blue-600 block">
                  Best Response Time
                </span>
                <span className="text-sm font-extrabold text-slate-900 block mt-1">
                  {comparisonResult.bestResponseTimeAlgorithm}
                </span>
              </div>
            </div>

            {/* Comparison Table */}
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-2xs">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-sans text-slate-700">
                    <th className="py-2.5 px-3 font-semibold">Algorithm</th>
                    <th className="py-2.5 px-3 font-semibold">Preemption</th>
                    <th className="py-2.5 px-3 font-semibold">Avg Waiting Time</th>
                    <th className="py-2.5 px-3 font-semibold">Avg Turnaround Time</th>
                    <th className="py-2.5 px-3 font-semibold">Avg Response Time</th>
                    <th className="py-2.5 px-3 font-semibold">Context Switches</th>
                    <th className="py-2.5 px-3 font-semibold">CPU Utilization</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {comparisonResult.results.map((res) => {
                    const isSelected = res.algorithm === effectiveAlgo;
                    return (
                      <tr
                        key={res.algorithm}
                        className={`hover:bg-slate-50/70 transition-colors ${
                          isSelected ? "bg-blue-50/50 font-bold" : ""
                        }`}
                      >
                        <td className="py-2.5 px-3 font-sans">
                          <div className="flex items-center gap-2">
                            {isSelected && (
                              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                            )}
                            <span>{res.algorithmName}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-sans">
                          <span
                            className={`px-2 py-0.5 rounded text-2xs font-semibold ${
                              res.isPreemptive
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-slate-100 text-slate-600 border border-slate-200"
                            }`}
                          >
                            {res.isPreemptive ? "Preemptive" : "Non-Preemptive"}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-bold text-purple-900">
                          {res.metrics.averageWaitingTime}t
                        </td>
                        <td className="py-2.5 px-3 font-bold text-emerald-900">
                          {res.metrics.averageTurnaroundTime}t
                        </td>
                        <td className="py-2.5 px-3 font-bold text-blue-900">
                          {res.metrics.averageResponseTime}t
                        </td>
                        <td className="py-2.5 px-3">{res.metrics.contextSwitches}</td>
                        <td className="py-2.5 px-3">{res.metrics.cpuUtilization}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
