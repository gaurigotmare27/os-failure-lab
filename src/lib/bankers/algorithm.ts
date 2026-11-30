/**
 * OS Failure Lab - Banker's Algorithm Implementation
 *
 * Implements Dijkstra's Banker's Algorithm for deadlock avoidance:
 * 1. Need Matrix calculation (Need = Maximum - Allocation)
 * 2. Safety Algorithm with step-by-step Work/Finish vectors
 * 3. Resource Request evaluation with non-mutating tentative allocation and rollback
 */

import type {
  BankerState,
  SafetyResult,
  SafetyStepLog,
  RequestEvaluationResult,
} from "./types";
import { validateBankerState, validateResourceRequest } from "./validation";

/**
 * Classical 5-process, 3-resource textbook starting sample dataset.
 * Total system capacity: A=10, B=5, C=7.
 */
export const defaultBankerSampleState: BankerState = {
  processNames: ["P0", "P1", "P2", "P3", "P4"],
  resourceNames: ["A", "B", "C"],
  available: [3, 3, 2],
  allocation: [
    [0, 1, 0], // P0
    [2, 0, 0], // P1
    [3, 0, 2], // P2
    [2, 1, 1], // P3
    [0, 0, 2], // P4
  ],
  maximum: [
    [7, 5, 3], // P0
    [3, 2, 2], // P1
    [9, 0, 2], // P2
    [2, 2, 2], // P3
    [4, 3, 3], // P4
  ],
};

/**
 * Calculates the Need Matrix: Need[i][j] = Maximum[i][j] - Allocation[i][j].
 */
export function calculateNeedMatrix(state: BankerState): number[][] {
  const P = state.processNames.length;
  const R = state.resourceNames.length;
  const need: number[][] = [];

  for (let i = 0; i < P; i++) {
    const row: number[] = [];
    for (let j = 0; j < R; j++) {
      const maxVal = state.maximum[i]?.[j] ?? 0;
      const allocVal = state.allocation[i]?.[j] ?? 0;
      row.push(Math.max(0, maxVal - allocVal));
    }
    need.push(row);
  }

  return need;
}

/**
 * Executes the Banker's Safety Algorithm.
 *
 * Algorithm Steps:
 * 1. Work = Available
 * 2. Finish[i] = false for all i
 * 3. Find index i such that: Finish[i] == false AND Need[i] <= Work
 * 4. Work = Work + Allocation[i]; Finish[i] = true; append P[i] to Safe Sequence; goto 3.
 * 5. If all Finish[i] == true => SAFE; otherwise => UNSAFE.
 */
export function runSafetyAlgorithm(state: BankerState): SafetyResult {
  const validationErrors = validateBankerState(state);
  if (validationErrors.length > 0) {
    throw new Error(validationErrors.map((e) => e.message).join("; "));
  }

  const P = state.processNames.length;
  const R = state.resourceNames.length;
  const need = calculateNeedMatrix(state);

  const work = [...state.available];
  const finish = new Array<boolean>(P).fill(false);
  const safeSequence: string[] = [];
  const steps: SafetyStepLog[] = [];

  let count = 0;

  while (count < P) {
    let found = false;

    for (let i = 0; i < P; i++) {
      if (!finish[i]) {
        // Check if Need[i] <= Work for all resource types
        let canAllocate = true;
        for (let j = 0; j < R; j++) {
          if (need[i][j] > work[j]) {
            canAllocate = false;
            break;
          }
        }

        if (canAllocate) {
          const workBefore = [...work];
          const allocation = [...state.allocation[i]];

          // Work = Work + Allocation[i]
          for (let j = 0; j < R; j++) {
            work[j] += allocation[j];
          }

          finish[i] = true;
          safeSequence.push(state.processNames[i]);
          count++;
          found = true;

          steps.push({
            stepNumber: steps.length + 1,
            processIndex: i,
            processName: state.processNames[i],
            need: [...need[i]],
            workBefore,
            allocation,
            workAfter: [...work],
            finishVector: [...finish],
          });
        }
      }
    }

    // If in this entire pass no process could be satisfied, system cannot finish all processes
    if (!found) {
      break;
    }
  }

  const isSafe = count === P;
  const unmetProcesses: string[] = [];
  finish.forEach((isDone, idx) => {
    if (!isDone) unmetProcesses.push(state.processNames[idx]);
  });

  const explanation = isSafe
    ? `The system is in a SAFE state. A safe execution sequence exists: [${safeSequence.join(" → ")}]. All processes can satisfy their maximum resource claims and terminate without entering deadlock.`
    : `The system is in an UNSAFE state. No safe sequence can satisfy processes [${unmetProcesses.join(", ")}] under worst-case maximum claims. Note: An unsafe state does NOT mean the system is currently deadlocked; rather, it means deadlock cannot be mathematically guaranteed to be avoided if processes claim their maximum needs simultaneously.`;

  return {
    isSafe,
    safeSequence,
    steps,
    finalWork: work,
    unmetProcesses,
    explanation,
  };
}

/**
 * Evaluates a dynamic resource request using Banker's Request Evaluation Algorithm.
 *
 * Algorithm Steps:
 * 1. Validate: Request <= Need
 * 2. Validate: Request <= Available
 * 3. Tentative allocation (deep cloned without mutating input state):
 *      Available = Available - Request
 *      Allocation[i] = Allocation[i] + Request
 * 4. Run safety algorithm on tentative state.
 * 5. If safe => Grant request; else => Deny request and restore (rollback).
 */
export function evaluateResourceRequest(
  state: BankerState,
  processIndex: number,
  requestVector: number[]
): RequestEvaluationResult {
  const pName = state.processNames[processIndex] ?? `P${processIndex}`;
  const need = calculateNeedMatrix(state);

  // Validate request
  const requestErrors = validateResourceRequest(state, processIndex, requestVector, need);
  if (requestErrors.length > 0) {
    return {
      granted: false,
      reason: requestErrors.map((e) => e.message).join(" "),
      processName: pName,
      requestVector,
    };
  }

  // Deep clone state to create tentative allocation state without mutating input
  const tentativeState: BankerState = structuredClone(state);
  const R = state.resourceNames.length;

  for (let j = 0; j < R; j++) {
    tentativeState.available[j] -= requestVector[j];
    tentativeState.allocation[processIndex][j] += requestVector[j];
  }

  // Evaluate safety of tentative state
  const safetyResult = runSafetyAlgorithm(tentativeState);

  if (safetyResult.isSafe) {
    return {
      granted: true,
      reason: `Request GRANTED: Granting requested resources [${requestVector.join(", ")}] to '${pName}' preserves system safety. Safe sequence: [${safetyResult.safeSequence.join(" → ")}].`,
      processName: pName,
      requestVector,
      tentativeState,
      safetyResult,
    };
  } else {
    return {
      granted: false,
      reason: `Request DENIED: Tentatively granting [${requestVector.join(", ")}] to '${pName}' leads to an UNSAFE state (unmet processes: [${safetyResult.unmetProcesses.join(", ")}]). Allocation is rolled back; '${pName}' must wait until resources are released.`,
      processName: pName,
      requestVector,
      tentativeState,
      safetyResult,
    };
  }
}
