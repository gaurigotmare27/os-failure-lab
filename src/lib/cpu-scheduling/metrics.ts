/**
 * OS Failure Lab - CPU Scheduling Metrics and Validation Engine
 *
 * Implements mathematical derivation of CT, TAT, WT, RT, and aggregated metrics,
 * input validation, and Gantt chart segment compression.
 */

import type {
  ProcessInput,
  GanttSegment,
  ProcessResult,
  CPUSchedulingMetrics,
  ProcessValidationError,
} from "./types";

/**
 * Validates a list of process inputs and algorithm parameters.
 */
export function validateProcessInputs(
  processes: ProcessInput[],
  timeQuantum?: number
): ProcessValidationError[] {
  const errors: ProcessValidationError[] = [];

  if (!processes || processes.length === 0) {
    errors.push({ field: "processes", message: "At least one process must be provided." });
    return errors;
  }

  const seenIds = new Set<string>();

  processes.forEach((p, idx) => {
    const label = `Process #${idx + 1}`;

    if (!p.id || p.id.trim() === "") {
      errors.push({ field: `id-${idx}`, message: `${label} must have a non-empty Process ID.` });
    } else if (seenIds.has(p.id.trim())) {
      errors.push({ field: `id-${idx}`, message: `Duplicate Process ID '${p.id}'. Process IDs must be unique.` });
    } else {
      seenIds.add(p.id.trim());
    }

    if (typeof p.arrivalTime !== "number" || isNaN(p.arrivalTime) || p.arrivalTime < 0) {
      errors.push({ field: `arrivalTime-${idx}`, message: `${label} arrival time must be a non-negative number (>= 0).` });
    }

    if (typeof p.burstTime !== "number" || isNaN(p.burstTime) || p.burstTime <= 0) {
      errors.push({ field: `burstTime-${idx}`, message: `${label} burst time must be a positive number (> 0).` });
    }

    if (typeof p.priority !== "number" || isNaN(p.priority) || !Number.isInteger(p.priority)) {
      errors.push({ field: `priority-${idx}`, message: `${label} priority must be a valid integer.` });
    }
  });

  if (timeQuantum !== undefined) {
    if (typeof timeQuantum !== "number" || isNaN(timeQuantum) || timeQuantum <= 0) {
      errors.push({ field: "timeQuantum", message: "Round Robin time quantum must be a positive integer (> 0)." });
    }
  }

  return errors;
}

/**
 * Merges consecutive identical Gantt segments into contiguous execution blocks.
 */
export function compressGanttChart(segments: GanttSegment[]): GanttSegment[] {
  if (segments.length === 0) return [];

  const compressed: GanttSegment[] = [];
  let current: GanttSegment = { ...segments[0] };

  for (let i = 1; i < segments.length; i++) {
    const next = segments[i];
    if (next.processId === current.processId && next.startTime === current.endTime) {
      current.endTime = next.endTime;
    } else {
      compressed.push(current);
      current = { ...next };
    }
  }
  compressed.push(current);

  return compressed;
}

/**
 * Calculates per-process and aggregated scheduling metrics from the raw execution segments.
 */
export function calculateCPUMetrics(
  processes: ProcessInput[],
  rawGanttChart: GanttSegment[]
): {
  ganttChart: GanttSegment[];
  processResults: ProcessResult[];
  metrics: CPUSchedulingMetrics;
} {
  const ganttChart = compressGanttChart(rawGanttChart);

  // Track first start time and completion time for each process
  const firstStartTimeMap = new Map<string, number>();
  const completionTimeMap = new Map<string, number>();

  for (const seg of ganttChart) {
    if (seg.processId !== null) {
      if (!firstStartTimeMap.has(seg.processId)) {
        firstStartTimeMap.set(seg.processId, seg.startTime);
      }
      completionTimeMap.set(seg.processId, seg.endTime);
    }
  }

  let totalWT = 0;
  let totalTAT = 0;
  let totalRT = 0;

  const processResults: ProcessResult[] = processes.map((p) => {
    const ct = completionTimeMap.get(p.id) ?? p.arrivalTime;
    const tat = Math.max(0, ct - p.arrivalTime);
    const wt = Math.max(0, tat - p.burstTime);
    const firstStart = firstStartTimeMap.get(p.id) ?? p.arrivalTime;
    const rt = Math.max(0, firstStart - p.arrivalTime);

    totalWT += wt;
    totalTAT += tat;
    totalRT += rt;

    return {
      id: p.id,
      arrivalTime: p.arrivalTime,
      burstTime: p.burstTime,
      priority: p.priority,
      completionTime: ct,
      turnaroundTime: tat,
      waitingTime: wt,
      responseTime: rt,
    };
  });

  const totalExecutionTime = ganttChart.length > 0 ? ganttChart[ganttChart.length - 1].endTime : 0;
  let cpuBusyTime = 0;
  let cpuIdleTime = 0;

  for (const seg of ganttChart) {
    const duration = seg.endTime - seg.startTime;
    if (seg.processId !== null) {
      cpuBusyTime += duration;
    } else {
      cpuIdleTime += duration;
    }
  }

  const cpuUtilization =
    totalExecutionTime > 0 ? Number(((cpuBusyTime / totalExecutionTime) * 100).toFixed(2)) : 0;

  // Count context switches: whenever process switches from one process to another process
  let contextSwitches = 0;
  for (let i = 0; i < ganttChart.length - 1; i++) {
    const cur = ganttChart[i].processId;
    const next = ganttChart[i + 1].processId;
    if (cur !== null && next !== null && cur !== next) {
      contextSwitches += 1;
    }
  }

  const numProcesses = processes.length;
  const metrics: CPUSchedulingMetrics = {
    totalExecutionTime,
    cpuBusyTime,
    cpuIdleTime,
    cpuUtilization,
    contextSwitches,
    averageWaitingTime: numProcesses > 0 ? Number((totalWT / numProcesses).toFixed(2)) : 0,
    averageTurnaroundTime: numProcesses > 0 ? Number((totalTAT / numProcesses).toFixed(2)) : 0,
    averageResponseTime: numProcesses > 0 ? Number((totalRT / numProcesses).toFixed(2)) : 0,
  };

  return {
    ganttChart,
    processResults,
    metrics,
  };
}
