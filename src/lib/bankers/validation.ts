/**
 * OS Failure Lab - Banker's Algorithm Validation
 *
 * Implements strict numerical and dimensional validations for the Available vector,
 * Allocation matrix, Maximum matrix, and dynamic Resource Requests.
 */

import type { BankerState, BankerValidationError } from "./types";

/**
 * Validates the complete state matrices and dimensions for the Banker's Algorithm.
 */
export function validateBankerState(state: BankerState): BankerValidationError[] {
  const errors: BankerValidationError[] = [];
  const P = state.processNames.length;
  const R = state.resourceNames.length;

  if (P < 1) {
    errors.push({ field: "processNames", message: "At least one process must be defined." });
  }
  if (R < 1) {
    errors.push({ field: "resourceNames", message: "At least one resource type must be defined." });
  }

  // Check Available Vector
  if (!state.available || state.available.length !== R) {
    errors.push({
      field: "available",
      message: `Available vector length (${state.available?.length ?? 0}) must match number of resources (${R}).`,
    });
  } else {
    state.available.forEach((val, j) => {
      const resName = state.resourceNames[j] ?? `R${j}`;
      if (typeof val !== "number" || isNaN(val) || val < 0 || !Number.isInteger(val)) {
        errors.push({
          field: `available-${j}`,
          message: `Available count for resource '${resName}' must be a non-negative integer (>= 0).`,
        });
      }
    });
  }

  // Check Allocation Matrix
  if (!state.allocation || state.allocation.length !== P) {
    errors.push({
      field: "allocation",
      message: `Allocation matrix row count (${state.allocation?.length ?? 0}) must match process count (${P}).`,
    });
  } else {
    for (let i = 0; i < P; i++) {
      const row = state.allocation[i];
      const pName = state.processNames[i] ?? `P${i}`;
      if (!row || row.length !== R) {
        errors.push({
          field: `allocation-row-${i}`,
          message: `Allocation row for process '${pName}' must have ${R} columns.`,
        });
      } else {
        for (let j = 0; j < R; j++) {
          const val = row[j];
          const rName = state.resourceNames[j] ?? `R${j}`;
          if (typeof val !== "number" || isNaN(val) || val < 0 || !Number.isInteger(val)) {
            errors.push({
              field: `allocation-${i}-${j}`,
              message: `Allocation [${pName}, ${rName}] must be a non-negative integer.`,
            });
          }
        }
      }
    }
  }

  // Check Maximum Matrix
  if (!state.maximum || state.maximum.length !== P) {
    errors.push({
      field: "maximum",
      message: `Maximum matrix row count (${state.maximum?.length ?? 0}) must match process count (${P}).`,
    });
  } else {
    for (let i = 0; i < P; i++) {
      const row = state.maximum[i];
      const pName = state.processNames[i] ?? `P${i}`;
      if (!row || row.length !== R) {
        errors.push({
          field: `maximum-row-${i}`,
          message: `Maximum row for process '${pName}' must have ${R} columns.`,
        });
      } else {
        for (let j = 0; j < R; j++) {
          const val = row[j];
          const rName = state.resourceNames[j] ?? `R${j}`;
          if (typeof val !== "number" || isNaN(val) || val < 0 || !Number.isInteger(val)) {
            errors.push({
              field: `maximum-${i}-${j}`,
              message: `Maximum claim [${pName}, ${rName}] must be a non-negative integer.`,
            });
          }
        }
      }
    }
  }

  // Cross-Matrix Validation: Allocation[i][j] <= Maximum[i][j]
  if (errors.length === 0) {
    for (let i = 0; i < P; i++) {
      const pName = state.processNames[i];
      for (let j = 0; j < R; j++) {
        const rName = state.resourceNames[j];
        const alloc = state.allocation[i][j];
        const max = state.maximum[i][j];
        if (alloc > max) {
          errors.push({
            field: `alloc-gt-max-${i}-${j}`,
            message: `Invalid Allocation: Process '${pName}' has allocation (${alloc}) exceeding maximum claim (${max}) for resource '${rName}'.`,
          });
        }
      }
    }
  }

  return errors;
}

/**
 * Validates a dynamic resource request vector against current Need and Available.
 */
export function validateResourceRequest(
  state: BankerState,
  processIndex: number,
  requestVector: number[],
  needMatrix: number[][]
): BankerValidationError[] {
  const errors: BankerValidationError[] = [];
  const R = state.resourceNames.length;
  const pName = state.processNames[processIndex] ?? `P${processIndex}`;

  if (processIndex < 0 || processIndex >= state.processNames.length) {
    errors.push({ field: "processIndex", message: `Invalid target process index: ${processIndex}` });
    return errors;
  }

  if (!requestVector || requestVector.length !== R) {
    errors.push({
      field: "requestVector",
      message: `Request vector must have exactly ${R} resource entries.`,
    });
    return errors;
  }

  for (let j = 0; j < R; j++) {
    const val = requestVector[j];
    const rName = state.resourceNames[j];

    if (typeof val !== "number" || isNaN(val) || val < 0 || !Number.isInteger(val)) {
      errors.push({
        field: `request-${j}`,
        message: `Requested count for '${rName}' must be a non-negative integer.`,
      });
      continue;
    }

    // Condition 1: Request[j] <= Need[i][j]
    const currentNeed = needMatrix[processIndex]?.[j] ?? 0;
    if (val > currentNeed) {
      errors.push({
        field: `request-gt-need-${j}`,
        message: `Error: Process '${pName}' requested ${val} units of '${rName}', which exceeds its declared maximum need (${currentNeed}).`,
      });
    }

    // Condition 2: Request[j] <= Available[j]
    const available = state.available[j];
    if (val > available) {
      errors.push({
        field: `request-gt-avail-${j}`,
        message: `Unavailable: Process '${pName}' requested ${val} units of '${rName}', but only ${available} units are currently available. Process must wait.`,
      });
    }
  }

  return errors;
}
