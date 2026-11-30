/**
 * OS Failure Lab - Banker's Deadlock Avoidance Algorithm Types
 *
 * Types for multi-resource allocation, safety sequences, and resource request evaluations.
 */

export interface BankerState {
  /** Ordered process identifiers (e.g. ["P0", "P1", "P2", "P3", "P4"]) */
  processNames: string[];
  /** Ordered resource type names (e.g. ["A", "B", "C"]) */
  resourceNames: string[];
  /** Available resource vector: length R */
  available: number[];
  /** Allocation matrix: P x R */
  allocation: number[][];
  /** Maximum matrix: P x R */
  maximum: number[][];
}

/**
 * Step log capturing step-by-step state of Work vector and Finish vector.
 */
export interface SafetyStepLog {
  stepNumber: number;
  processIndex: number;
  processName: string;
  need: number[];
  workBefore: number[];
  allocation: number[];
  workAfter: number[];
  finishVector: boolean[];
}

/**
 * Output result of the Banker's Safety Algorithm.
 */
export interface SafetyResult {
  isSafe: boolean;
  safeSequence: string[];
  steps: SafetyStepLog[];
  finalWork: number[];
  unmetProcesses: string[];
  explanation: string;
}

/**
 * Evaluation of a dynamic resource request.
 */
export interface RequestEvaluationResult {
  granted: boolean;
  reason: string;
  processName: string;
  requestVector: number[];
  tentativeState?: BankerState;
  safetyResult?: SafetyResult;
}

/**
 * Validation error details for user input matrices.
 */
export interface BankerValidationError {
  field: string;
  message: string;
}
