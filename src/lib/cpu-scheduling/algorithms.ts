/**
 * OS Failure Lab - CPU Scheduling Algorithms
 *
 * Implements deterministic execution of the five classical CPU process scheduling algorithms:
 * 1. FCFS (First Come First Serve)
 * 2. SJF (Shortest Job First - Non-preemptive)
 * 3. SRTF (Shortest Remaining Time First - Preemptive SJF)
 * 4. Priority Scheduling (Non-preemptive & Preemptive: lower number = higher priority)
 * 5. Round Robin (FIFO with precise arrival-before-preemption queue ordering)
 */

import type {
  ProcessInput,
  GanttSegment,
  CPUSchedulingAlgorithmType,
  CPUSchedulingResult,
  CPUSchedulingComparison,
} from "./types";
import { calculateCPUMetrics, validateProcessInputs } from "./metrics";

/**
 * Default editable process dataset demonstrating algorithm differences.
 */
export const defaultProcessDataset: ProcessInput[] = [
  { id: "P1", arrivalTime: 0, burstTime: 5, priority: 3 },
  { id: "P2", arrivalTime: 1, burstTime: 3, priority: 1 },
  { id: "P3", arrivalTime: 2, burstTime: 8, priority: 4 },
  { id: "P4", arrivalTime: 3, burstTime: 2, priority: 2 },
  { id: "P5", arrivalTime: 4, burstTime: 4, priority: 5 },
];

/**
 * 1. FCFS (First Come First Serve)
 * Non-preemptive, executes in strict arrival order with stable tie-breaking.
 */
export function scheduleFCFS(processes: ProcessInput[]): GanttSegment[] {
  if (processes.length === 0) return [];

  // Stable sort by arrival time, then input index
  const sorted = processes
    .map((p, idx) => ({ ...p, origIndex: idx }))
    .sort((a, b) => a.arrivalTime - b.arrivalTime || a.origIndex - b.origIndex);

  const segments: GanttSegment[] = [];
  let currentTime = 0;

  for (const proc of sorted) {
    if (currentTime < proc.arrivalTime) {
      // CPU Idle interval
      segments.push({
        processId: null,
        startTime: currentTime,
        endTime: proc.arrivalTime,
      });
      currentTime = proc.arrivalTime;
    }

    segments.push({
      processId: proc.id,
      startTime: currentTime,
      endTime: currentTime + proc.burstTime,
    });
    currentTime += proc.burstTime;
  }

  return segments;
}

/**
 * 2. SJF (Shortest Job First - Non-preemptive)
 * Non-preemptive: selects the shortest burst time among arrived processes.
 */
export function scheduleSJF(processes: ProcessInput[]): GanttSegment[] {
  if (processes.length === 0) return [];

  const indexed = processes.map((p, idx) => ({ ...p, origIndex: idx }));
  const completed = new Set<string>();
  const segments: GanttSegment[] = [];
  let currentTime = 0;

  while (completed.size < processes.length) {
    // Eligible arrived uncompleted processes
    const eligible = indexed.filter(
      (p) => !completed.has(p.id) && p.arrivalTime <= currentTime
    );

    if (eligible.length === 0) {
      // Find the next arriving uncompleted process
      const uncompleted = indexed.filter((p) => !completed.has(p.id));
      const nextArrival = Math.min(...uncompleted.map((p) => p.arrivalTime));

      segments.push({
        processId: null,
        startTime: currentTime,
        endTime: nextArrival,
      });
      currentTime = nextArrival;
      continue;
    }

    // Select shortest burst time; tie-break on arrival time, then original index
    eligible.sort((a, b) => {
      if (a.burstTime !== b.burstTime) return a.burstTime - b.burstTime;
      if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
      return a.origIndex - b.origIndex;
    });

    const selected = eligible[0];
    segments.push({
      processId: selected.id,
      startTime: currentTime,
      endTime: currentTime + selected.burstTime,
    });

    currentTime += selected.burstTime;
    completed.add(selected.id);
  }

  return segments;
}

/**
 * 3. SRTF (Shortest Remaining Time First - Preemptive SJF)
 * Preempts whenever a process arrives with strictly shorter remaining burst time.
 */
export function scheduleSRTF(processes: ProcessInput[]): GanttSegment[] {
  if (processes.length === 0) return [];

  const indexed = processes.map((p, idx) => ({
    ...p,
    origIndex: idx,
    remainingTime: p.burstTime,
  }));

  const segments: GanttSegment[] = [];
  let completedCount = 0;
  let currentTime = 0;

  while (completedCount < processes.length) {
    const eligible = indexed.filter(
      (p) => p.remainingTime > 0 && p.arrivalTime <= currentTime
    );

    if (eligible.length === 0) {
      const uncompleted = indexed.filter((p) => p.remainingTime > 0);
      const nextArrival = Math.min(...uncompleted.map((p) => p.arrivalTime));

      segments.push({
        processId: null,
        startTime: currentTime,
        endTime: nextArrival,
      });
      currentTime = nextArrival;
      continue;
    }

    // Select shortest remaining time; tie-break on arrival time, then original index
    eligible.sort((a, b) => {
      if (a.remainingTime !== b.remainingTime) return a.remainingTime - b.remainingTime;
      if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
      return a.origIndex - b.origIndex;
    });

    const selected = eligible[0];

    // Find next event: either another process arrives or current process finishes
    const futureArrivals = indexed
      .filter((p) => p.remainingTime > 0 && p.arrivalTime > currentTime)
      .map((p) => p.arrivalTime);

    const nextEventTime =
      futureArrivals.length > 0
        ? Math.min(currentTime + selected.remainingTime, Math.min(...futureArrivals))
        : currentTime + selected.remainingTime;

    const runDuration = Math.max(1, nextEventTime - currentTime);

    segments.push({
      processId: selected.id,
      startTime: currentTime,
      endTime: currentTime + runDuration,
    });

    selected.remainingTime -= runDuration;
    currentTime += runDuration;

    if (selected.remainingTime <= 0) {
      completedCount++;
    }
  }

  return segments;
}

/**
 * 4. Priority Scheduling (Non-preemptive & Preemptive)
 * Convention: LOWER numerical value = HIGHER priority (e.g. Priority 1 > Priority 5).
 */
export function schedulePriority(
  processes: ProcessInput[],
  isPreemptive: boolean
): GanttSegment[] {
  if (processes.length === 0) return [];

  const indexed = processes.map((p, idx) => ({
    ...p,
    origIndex: idx,
    remainingTime: p.burstTime,
  }));

  const segments: GanttSegment[] = [];
  let completedCount = 0;
  let currentTime = 0;

  if (!isPreemptive) {
    // Non-preemptive Priority
    const completed = new Set<string>();

    while (completed.size < processes.length) {
      const eligible = indexed.filter(
        (p) => !completed.has(p.id) && p.arrivalTime <= currentTime
      );

      if (eligible.length === 0) {
        const uncompleted = indexed.filter((p) => !completed.has(p.id));
        const nextArrival = Math.min(...uncompleted.map((p) => p.arrivalTime));

        segments.push({
          processId: null,
          startTime: currentTime,
          endTime: nextArrival,
        });
        currentTime = nextArrival;
        continue;
      }

      // Lowest numerical priority value = highest priority
      eligible.sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority;
        if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
        return a.origIndex - b.origIndex;
      });

      const selected = eligible[0];
      segments.push({
        processId: selected.id,
        startTime: currentTime,
        endTime: currentTime + selected.burstTime,
      });

      currentTime += selected.burstTime;
      completed.add(selected.id);
    }
  } else {
    // Preemptive Priority
    while (completedCount < processes.length) {
      const eligible = indexed.filter(
        (p) => p.remainingTime > 0 && p.arrivalTime <= currentTime
      );

      if (eligible.length === 0) {
        const uncompleted = indexed.filter((p) => p.remainingTime > 0);
        const nextArrival = Math.min(...uncompleted.map((p) => p.arrivalTime));

        segments.push({
          processId: null,
          startTime: currentTime,
          endTime: nextArrival,
        });
        currentTime = nextArrival;
        continue;
      }

      // Lowest numerical priority value = highest priority
      eligible.sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority;
        if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
        return a.origIndex - b.origIndex;
      });

      const selected = eligible[0];

      // Next event time: either future arrival or process completion
      const futureArrivals = indexed
        .filter((p) => p.remainingTime > 0 && p.arrivalTime > currentTime)
        .map((p) => p.arrivalTime);

      const nextEventTime =
        futureArrivals.length > 0
          ? Math.min(currentTime + selected.remainingTime, Math.min(...futureArrivals))
          : currentTime + selected.remainingTime;

      const runDuration = Math.max(1, nextEventTime - currentTime);

      segments.push({
        processId: selected.id,
        startTime: currentTime,
        endTime: currentTime + runDuration,
      });

      selected.remainingTime -= runDuration;
      currentTime += runDuration;

      if (selected.remainingTime <= 0) {
        completedCount++;
      }
    }
  }

  return segments;
}

/**
 * 5. Round Robin Scheduling
 *
 * Rules:
 * - FIFO ready queue.
 * - Configurable time quantum.
 * - Invariant: Processes arriving during an active time slice MUST enter the
 *   ready queue before the just-preempted process is appended to the tail.
 */
export function scheduleRoundRobin(
  processes: ProcessInput[],
  timeQuantum: number
): GanttSegment[] {
  if (processes.length === 0) return [];
  const quantum = Math.max(1, timeQuantum);

  // Sort by arrival time then input index to know initial order
  const indexed = processes.map((p, idx) => ({
    ...p,
    origIndex: idx,
    remainingTime: p.burstTime,
  }));

  const segments: GanttSegment[] = [];
  const readyQueue: string[] = [];
  const enqueued = new Set<string>();
  let completedCount = 0;
  let currentTime = 0;

  // Helper to enqueue all processes that have arrived up to target time
  const enqueueArrived = (time: number) => {
    const arrived = indexed
      .filter((p) => p.arrivalTime <= time && !enqueued.has(p.id))
      .sort((a, b) => a.arrivalTime - b.arrivalTime || a.origIndex - b.origIndex);

    for (const p of arrived) {
      readyQueue.push(p.id);
      enqueued.add(p.id);
    }
  };

  // Initial enqueue at time 0
  enqueueArrived(currentTime);

  while (completedCount < processes.length) {
    if (readyQueue.length === 0) {
      // Find next arriving process
      const uncompleted = indexed.filter((p) => p.remainingTime > 0 && !enqueued.has(p.id));
      if (uncompleted.length === 0) break;

      const nextArrival = Math.min(...uncompleted.map((p) => p.arrivalTime));
      segments.push({
        processId: null,
        startTime: currentTime,
        endTime: nextArrival,
      });
      currentTime = nextArrival;
      enqueueArrived(currentTime);
      continue;
    }

    const currentId = readyQueue.shift()!;
    const proc = indexed.find((p) => p.id === currentId)!;

    const sliceDuration = Math.min(quantum, proc.remainingTime);
    const sliceEnd = currentTime + sliceDuration;

    segments.push({
      processId: proc.id,
      startTime: currentTime,
      endTime: sliceEnd,
    });

    proc.remainingTime -= sliceDuration;
    currentTime = sliceEnd;

    // IMPORTANT: Enqueue newly arrived processes that arrived during this slice
    // BEFORE re-appending the currently preempted process.
    enqueueArrived(currentTime);

    if (proc.remainingTime > 0) {
      readyQueue.push(proc.id);
    } else {
      completedCount++;
    }
  }

  return segments;
}

/**
 * Executes a chosen CPU scheduling algorithm and computes complete metrics.
 */
export function runCPUScheduling(
  algorithm: CPUSchedulingAlgorithmType,
  processes: ProcessInput[],
  timeQuantum = 2
): CPUSchedulingResult {
  const errors = validateProcessInputs(processes, algorithm === "ROUND_ROBIN" ? timeQuantum : undefined);
  if (errors.length > 0) {
    throw new Error(errors.map((e) => e.message).join("; "));
  }

  let rawSegments: GanttSegment[] = [];
  let algorithmName = "First Come First Serve (FCFS)";
  let isPreemptive = false;

  switch (algorithm) {
    case "FCFS":
      rawSegments = scheduleFCFS(processes);
      algorithmName = "First Come First Serve (FCFS)";
      isPreemptive = false;
      break;

    case "SJF":
      rawSegments = scheduleSJF(processes);
      algorithmName = "Shortest Job First (SJF Non-preemptive)";
      isPreemptive = false;
      break;

    case "SRTF":
      rawSegments = scheduleSRTF(processes);
      algorithmName = "Shortest Remaining Time First (SRTF Preemptive)";
      isPreemptive = true;
      break;

    case "PRIORITY_NON_PREEMPTIVE":
      rawSegments = schedulePriority(processes, false);
      algorithmName = "Priority Scheduling (Non-preemptive)";
      isPreemptive = false;
      break;

    case "PRIORITY_PREEMPTIVE":
      rawSegments = schedulePriority(processes, true);
      algorithmName = "Priority Scheduling (Preemptive)";
      isPreemptive = true;
      break;

    case "ROUND_ROBIN":
      rawSegments = scheduleRoundRobin(processes, timeQuantum);
      algorithmName = `Round Robin (RR, Quantum = ${timeQuantum})`;
      isPreemptive = true;
      break;
  }

  const { ganttChart, processResults, metrics } = calculateCPUMetrics(processes, rawSegments);

  return {
    algorithm,
    algorithmName,
    timeQuantum: algorithm === "ROUND_ROBIN" ? timeQuantum : undefined,
    isPreemptive,
    ganttChart,
    processResults,
    metrics,
  };
}

/**
 * Runs all algorithms across the same workload and identifies performance leaders.
 */
export function compareAllAlgorithms(
  processes: ProcessInput[],
  timeQuantum = 2
): CPUSchedulingComparison {
  const algos: CPUSchedulingAlgorithmType[] = [
    "FCFS",
    "SJF",
    "SRTF",
    "PRIORITY_NON_PREEMPTIVE",
    "PRIORITY_PREEMPTIVE",
    "ROUND_ROBIN",
  ];

  const results: CPUSchedulingResult[] = algos.map((algo) =>
    runCPUScheduling(algo, processes, timeQuantum)
  );

  let bestWT = results[0];
  let bestTAT = results[0];
  let bestRT = results[0];

  for (const res of results) {
    if (res.metrics.averageWaitingTime < bestWT.metrics.averageWaitingTime) {
      bestWT = res;
    }
    if (res.metrics.averageTurnaroundTime < bestTAT.metrics.averageTurnaroundTime) {
      bestTAT = res;
    }
    if (res.metrics.averageResponseTime < bestRT.metrics.averageResponseTime) {
      bestRT = res;
    }
  }

  return {
    results,
    bestWaitingTimeAlgorithm: bestWT.algorithmName,
    bestTurnaroundTimeAlgorithm: bestTAT.algorithmName,
    bestResponseTimeAlgorithm: bestRT.algorithmName,
  };
}
