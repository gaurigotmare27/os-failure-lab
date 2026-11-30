/**
 * OS Failure Lab - CPU Scheduling Engine Types
 *
 * Types for discrete CPU process scheduling algorithms:
 * FCFS, SJF, SRTF, Priority (Preemptive & Non-Preemptive), and Round Robin.
 */

export type CPUSchedulingAlgorithmType =
  | "FCFS"
  | "SJF"
  | "SRTF"
  | "PRIORITY_NON_PREEMPTIVE"
  | "PRIORITY_PREEMPTIVE"
  | "ROUND_ROBIN";

/**
 * Raw input definition for a simulated CPU process.
 */
export interface ProcessInput {
  id: string;
  arrivalTime: number;
  burstTime: number;
  priority: number; // For CPU Scheduling Lab: LOWER numerical value = HIGHER priority
}

/**
 * Continuous time segment in the CPU Gantt chart execution timeline.
 */
export interface GanttSegment {
  /** Process ID executing in this segment, or null if the CPU was idle */
  processId: string | null;
  /** Start time of this slice (inclusive) */
  startTime: number;
  /** End time of this slice (inclusive endpoint) */
  endTime: number;
}

/**
 * Performance metrics calculated for an individual process.
 */
export interface ProcessResult {
  id: string;
  arrivalTime: number;
  burstTime: number;
  priority: number;
  /** CT = Completion Time (finishing time) */
  completionTime: number;
  /** TAT = CT - Arrival Time */
  turnaroundTime: number;
  /** WT = TAT - Burst Time */
  waitingTime: number;
  /** RT = First CPU Start Time - Arrival Time */
  responseTime: number;
}

/**
 * Aggregated schedule performance metrics across the entire workload.
 */
export interface CPUSchedulingMetrics {
  totalExecutionTime: number;
  cpuBusyTime: number;
  cpuIdleTime: number;
  cpuUtilization: number; // percentage (0 - 100)
  contextSwitches: number;
  averageWaitingTime: number;
  averageTurnaroundTime: number;
  averageResponseTime: number;
}

/**
 * Complete result output of a CPU scheduling algorithm execution.
 */
export interface CPUSchedulingResult {
  algorithm: CPUSchedulingAlgorithmType;
  algorithmName: string;
  timeQuantum?: number;
  isPreemptive: boolean;
  ganttChart: GanttSegment[];
  processResults: ProcessResult[];
  metrics: CPUSchedulingMetrics;
}

/**
 * Side-by-side comparison across multiple CPU scheduling algorithms.
 */
export interface CPUSchedulingComparison {
  results: CPUSchedulingResult[];
  bestWaitingTimeAlgorithm: string;
  bestTurnaroundTimeAlgorithm: string;
  bestResponseTimeAlgorithm: string;
}

/**
 * Validation error details for user inputs.
 */
export interface ProcessValidationError {
  field: string;
  message: string;
}
