"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { DashboardLayout } from "@/components/DashboardLayout";
import {
  BankerState,
  SafetyResult,
  RequestEvaluationResult,
  defaultBankerSampleState,
  calculateNeedMatrix,
  runSafetyAlgorithm,
  evaluateResourceRequest,
  validateBankerState,
} from "@/lib/bankers";
import {
  RotateCcwIcon,
  CheckCircleIcon,
  ShieldAlertIcon,
  ArrowRightIcon,
} from "@/components/icons";

export default function BankersAlgorithmPage() {
  const [state, setState] = useState<BankerState>(() =>
    structuredClone(defaultBankerSampleState)
  );

  // Dynamic Resource Request form state
  const [selectedProcessIdx, setSelectedProcessIdx] = useState<number>(1);
  const [requestVector, setRequestVector] = useState<number[]>(() => [1, 0, 2]);
  const [requestResult, setRequestResult] = useState<RequestEvaluationResult | null>(null);

  // Total Resources Helper State (Textbook capacity helper)
  const [showTotalHelper, setShowTotalHelper] = useState<boolean>(false);
  const [totalResourcesInput, setTotalResourcesInput] = useState<number[]>(() => [10, 5, 7]);

  // Sum of currently allocated resources across all processes
  const totalAllocated = useMemo(() => {
    return state.resourceNames.map((_, j) =>
      state.allocation.reduce((sum, row) => sum + (row[j] ?? 0), 0)
    );
  }, [state.allocation, state.resourceNames]);

  // Implied Total System Resources = Available + Total Allocated
  const impliedTotal = useMemo(() => {
    return state.resourceNames.map(
      (_, j) => (state.available[j] ?? 0) + totalAllocated[j]
    );
  }, [state.available, totalAllocated, state.resourceNames]);

  // Handle setting Available from Total Resources: Available = Total - Allocated
  const handleApplyTotalResources = () => {
    const newAvailable = totalResourcesInput.map((tot, j) =>
      Math.max(0, tot - (totalAllocated[j] ?? 0))
    );
    setState({ ...state, available: newAvailable });
    setRequestResult(null);
  };

  // Calculate auto-derived Need Matrix
  const needMatrix = useMemo(() => {
    return calculateNeedMatrix(state);
  }, [state]);

  // Validation
  const validationErrors = useMemo(() => {
    return validateBankerState(state);
  }, [state]);

  // Safety evaluation
  const safetyResult: SafetyResult | null = useMemo(() => {
    if (validationErrors.length > 0) return null;
    try {
      return runSafetyAlgorithm(state);
    } catch {
      return null;
    }
  }, [state, validationErrors]);

  // Dimension helpers
  const P = state.processNames.length;
  const R = state.resourceNames.length;

  const handleProcessCountChange = (newCount: number) => {
    if (newCount < 2 || newCount > 8) return;
    const newProcessNames = Array.from({ length: newCount }, (_, i) => `P${i}`);
    const newAllocation = Array.from({ length: newCount }, (_, i) =>
      state.allocation[i] ? [...state.allocation[i]] : new Array(R).fill(0)
    );
    const newMaximum = Array.from({ length: newCount }, (_, i) =>
      state.maximum[i] ? [...state.maximum[i]] : new Array(R).fill(1)
    );

    setState({
      ...state,
      processNames: newProcessNames,
      allocation: newAllocation,
      maximum: newMaximum,
    });
    if (selectedProcessIdx >= newCount) {
      setSelectedProcessIdx(0);
    }
    setRequestResult(null);
  };

  const handleResourceCountChange = (newCount: number) => {
    if (newCount < 1 || newCount > 6) return;
    const alphabet = ["A", "B", "C", "D", "E", "F"];
    const newResourceNames = alphabet.slice(0, newCount);

    const newAvailable = Array.from({ length: newCount }, (_, j) =>
      state.available[j] !== undefined ? state.available[j] : 2
    );

    const newAllocation = state.allocation.map((row) =>
      Array.from({ length: newCount }, (_, j) => (row[j] !== undefined ? row[j] : 0))
    );

    const newMaximum = state.maximum.map((row) =>
      Array.from({ length: newCount }, (_, j) => (row[j] !== undefined ? row[j] : 1))
    );

    setState({
      ...state,
      resourceNames: newResourceNames,
      available: newAvailable,
      allocation: newAllocation,
      maximum: newMaximum,
    });

    setRequestVector(new Array(newCount).fill(0));
    setTotalResourcesInput(Array.from({ length: newCount }, (_, j) => totalResourcesInput[j] ?? 10));
    setRequestResult(null);
  };

  // Editable cell update handlers
  const handleUpdateAvailable = (rIdx: number, valStr: string) => {
    const val = Math.max(0, parseInt(valStr) || 0);
    const next = [...state.available];
    next[rIdx] = val;
    setState({ ...state, available: next });
    setRequestResult(null);
  };

  const handleUpdateAllocation = (pIdx: number, rIdx: number, valStr: string) => {
    const val = Math.max(0, parseInt(valStr) || 0);
    const nextAlloc = state.allocation.map((r) => [...r]);
    nextAlloc[pIdx][rIdx] = val;
    setState({ ...state, allocation: nextAlloc });
    setRequestResult(null);
  };

  const handleUpdateMaximum = (pIdx: number, rIdx: number, valStr: string) => {
    const val = Math.max(0, parseInt(valStr) || 0);
    const nextMax = state.maximum.map((r) => [...r]);
    nextMax[pIdx][rIdx] = val;
    setState({ ...state, maximum: nextMax });
    setRequestResult(null);
  };

  const handleRestoreSample = () => {
    setState(structuredClone(defaultBankerSampleState));
    setSelectedProcessIdx(1);
    setRequestVector([1, 0, 2]);
    setTotalResourcesInput([10, 5, 7]);
    setRequestResult(null);
  };

  // Evaluate dynamic resource request
  const handleEvaluateRequest = () => {
    const result = evaluateResourceRequest(state, selectedProcessIdx, requestVector);
    setRequestResult(result);
  };

  const handleApplyGrantedRequest = () => {
    if (requestResult?.granted && requestResult.tentativeState) {
      setState(requestResult.tentativeState);
      setRequestResult(null);
    }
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
            <span className="font-semibold text-slate-800">Banker&apos;s Algorithm</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                Banker&apos;s Deadlock Avoidance Laboratory
              </h1>
              <p className="text-sm sm:text-base text-slate-600 mt-1 max-w-3xl">
                Evaluate multi-resource safety vectors, derive Need matrices, compute safe execution sequences, and evaluate dynamic resource requests with automatic rollback.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRestoreSample}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
              >
                <RotateCcwIcon size={14} className="text-slate-500" />
                <span>Restore Textbook Sample (5P, 3R)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Configuration Bar: Dimension Selectors & Available Vector */}
        <div className="lab-card p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Dimensions */}
            <div className="flex flex-wrap items-center gap-5">
              <div className="flex items-center gap-2">
                <label htmlFor="proc-count" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Processes:
                </label>
                <select
                  id="proc-count"
                  value={P}
                  onChange={(e) => handleProcessCountChange(parseInt(e.target.value))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                >
                  {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} Processes (P0–P{n - 1})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="res-count" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Resource Types:
                </label>
                <select
                  id="res-count"
                  value={R}
                  onChange={(e) => handleResourceCountChange(parseInt(e.target.value))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n} Types ({["A", "B", "C", "D", "E", "F"].slice(0, n).join(", ")})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Available Resource Vector */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-center gap-3 bg-blue-50/60 border border-blue-200 rounded-lg p-2.5">
                <div>
                  <span className="text-xs font-bold text-blue-900 uppercase tracking-wider block">
                    Available Vector:
                  </span>
                  <span className="text-2xs text-blue-700 font-mono">
                    (Currently Free / Unallocated)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {state.resourceNames.map((rName, j) => (
                    <div key={rName} className="flex items-center gap-1">
                      <span className="text-xs font-mono font-bold text-blue-700">{rName}:</span>
                      <input
                        type="number"
                        min="0"
                        value={state.available[j] ?? 0}
                        onChange={(e) => handleUpdateAvailable(j, e.target.value)}
                        className="w-14 rounded border border-blue-300 bg-white px-2 py-0.5 text-xs font-mono font-bold text-center text-blue-900 focus:outline-hidden focus:ring-1 focus:ring-blue-500 shadow-2xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Toggle Total Resources Helper */}
              <button
                type="button"
                onClick={() => setShowTotalHelper(!showTotalHelper)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors shadow-2xs"
              >
                <span>{showTotalHelper ? "Hide Total Helper" : "Calculate from Total Resources"}</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics & Total Resources Helper Panel */}
          <div className="pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-4 text-slate-600 font-mono">
              <span>
                Total Allocated (<span className="font-sans">∑Alloc</span>):{" "}
                <strong className="text-slate-900">[{totalAllocated.join(", ")}]</strong>
              </span>
              <span className="text-slate-300">|</span>
              <span>
                Available (Free):{" "}
                <strong className="text-blue-700">[{state.available.join(", ")}]</strong>
              </span>
              <span className="text-slate-300">|</span>
              <span>
                Implied Total Capacity:{" "}
                <strong className="text-emerald-700">[{impliedTotal.join(", ")}]</strong>
              </span>
            </div>
          </div>

          {/* Total System Resources Calculator Panel */}
          {showTotalHelper && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-blue-200/80 pb-2">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-950">
                    Textbook Total System Resources (E) Calculator
                  </h4>
                  <p className="text-2xs text-blue-800">
                    Formula: Available = Total System Resources − Total Allocated (∑ Allocation)
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-800 font-mono">
                    Total System Resources (E):
                  </span>
                  <div className="flex items-center gap-2">
                    {state.resourceNames.map((rName, j) => (
                      <div key={rName} className="flex items-center gap-1">
                        <span className="text-xs font-mono font-bold text-slate-700">{rName}:</span>
                        <input
                          type="number"
                          min="0"
                          value={totalResourcesInput[j] ?? 10}
                          onChange={(e) => {
                            const val = Math.max(0, parseInt(e.target.value) || 0);
                            const next = [...totalResourcesInput];
                            next[j] = val;
                            setTotalResourcesInput(next);
                          }}
                          className="w-14 rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-mono font-bold text-center text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-blue-500 shadow-2xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono text-slate-700">
                  <span>− Allocated: [{totalAllocated.join(", ")}]</span>
                  <span>= Available: <strong>[{totalResourcesInput.map((t, j) => Math.max(0, t - (totalAllocated[j] ?? 0))).join(", ")}]</strong></span>
                </div>

                <button
                  type="button"
                  onClick={handleApplyTotalResources}
                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-bold text-white transition-colors shadow-xs"
                >
                  <span>Apply Computed Available Vector</span>
                </button>
              </div>

              <div className="p-2.5 rounded-lg bg-white/80 border border-blue-200 text-2xs text-blue-900 leading-relaxed">
                <strong>💡 Operating Systems Concept Note:</strong> In textbook problems (Silberschatz / Galvin), when given <em>&ldquo;Total instances in the system: A=10, B=5, C=7&rdquo;</em>, this is the <strong>Total Capacity</strong>, NOT the Available vector. The Available vector is the unallocated portion: <code>Available = Total [10, 5, 7] − Allocated [7, 2, 5] = [3, 3, 2]</code>. If you enter [10, 5, 7] into Available directly, you give the system 10 free A&apos;s on top of 7 already allocated (17 total), causing P0 to run first.
              </div>
            </div>
          )}
        </div>

        {/* Validation Errors Alert */}
        {validationErrors.length > 0 && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-rose-800 mb-1">
              Configuration Errors:
            </h4>
            <ul className="list-disc list-inside text-xs text-rose-700 space-y-0.5">
              {validationErrors.map((err, i) => (
                <li key={i}>{err.message}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Matrices Grid: Allocation Matrix, Maximum Matrix, and Derived Need Matrix */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Allocation Matrix (Editable) */}
          <div className="lab-card p-5 space-y-3">
            <div className="border-b border-slate-200 pb-2.5 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Allocation Matrix
                </h3>
                <p className="text-2xs text-slate-500">Currently assigned resources</p>
              </div>
              <span className="text-2xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                Editable
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-center text-xs font-mono">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-sans border-b border-slate-200">
                    <th className="py-2 px-2 text-left">Proc</th>
                    {state.resourceNames.map((r) => (
                      <th key={r} className="py-2 px-2 font-bold">{r}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {state.processNames.map((pName, i) => (
                    <tr key={pName} className="hover:bg-slate-50/70">
                      <td className="py-2 px-2 text-left font-bold text-slate-900">{pName}</td>
                      {state.resourceNames.map((_, j) => (
                        <td key={j} className="py-1 px-1">
                          <input
                            type="number"
                            min="0"
                            value={state.allocation[i]?.[j] ?? 0}
                            onChange={(e) => handleUpdateAllocation(i, j, e.target.value)}
                            className="w-12 rounded border border-slate-200 bg-white px-1.5 py-1 text-center font-bold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Maximum Matrix (Editable) */}
          <div className="lab-card p-5 space-y-3">
            <div className="border-b border-slate-200 pb-2.5 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Maximum Claim Matrix
                </h3>
                <p className="text-2xs text-slate-500">Max potential resource demand</p>
              </div>
              <span className="text-2xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                Editable
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-center text-xs font-mono">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-sans border-b border-slate-200">
                    <th className="py-2 px-2 text-left">Proc</th>
                    {state.resourceNames.map((r) => (
                      <th key={r} className="py-2 px-2 font-bold">{r}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {state.processNames.map((pName, i) => (
                    <tr key={pName} className="hover:bg-slate-50/70">
                      <td className="py-2 px-2 text-left font-bold text-slate-900">{pName}</td>
                      {state.resourceNames.map((_, j) => (
                        <td key={j} className="py-1 px-1">
                          <input
                            type="number"
                            min="0"
                            value={state.maximum[i]?.[j] ?? 0}
                            onChange={(e) => handleUpdateMaximum(i, j, e.target.value)}
                            className="w-12 rounded border border-slate-200 bg-white px-1.5 py-1 text-center font-bold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Need Matrix (Automatically Calculated) */}
          <div className="lab-card p-5 space-y-3 bg-blue-50/20 border-blue-200">
            <div className="border-b border-blue-100 pb-2.5 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-900">
                  Derived Need Matrix
                </h3>
                <p className="text-2xs text-blue-700 font-mono">Need = Maximum − Allocation</p>
              </div>
              <span className="text-2xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                Auto-Derived
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-center text-xs font-mono">
                <thead>
                  <tr className="bg-blue-50 text-blue-900 font-sans border-b border-blue-200">
                    <th className="py-2 px-2 text-left">Proc</th>
                    {state.resourceNames.map((r) => (
                      <th key={r} className="py-2 px-2 font-bold">{r}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-100 text-slate-800">
                  {state.processNames.map((pName, i) => (
                    <tr key={pName} className="hover:bg-blue-50/50">
                      <td className="py-2 px-2 text-left font-bold text-blue-950">{pName}</td>
                      {state.resourceNames.map((_, j) => (
                        <td key={j} className="py-2 px-2 font-bold text-blue-900">
                          {needMatrix[i]?.[j] ?? 0}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Safety Algorithm Results Card */}
        <div className="lab-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <span className="text-2xs font-bold uppercase tracking-wider text-blue-600 block">
                Safety Verification Engine
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                Banker&apos;s Safety Algorithm Execution
              </h2>
            </div>

            {safetyResult && (
              <div
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold border shadow-xs ${
                  safetyResult.isSafe
                    ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                    : "bg-rose-50 text-rose-800 border-rose-300"
                }`}
              >
                {safetyResult.isSafe ? (
                  <>
                    <CheckCircleIcon size={18} className="text-emerald-600" />
                    <span>SYSTEM STATE: SAFE</span>
                  </>
                ) : (
                  <>
                    <ShieldAlertIcon size={18} className="text-rose-600" />
                    <span>SYSTEM STATE: UNSAFE</span>
                  </>
                )}
              </div>
            )}
          </div>

          {safetyResult && (
            <div className="space-y-4">
              {/* Safe Sequence Banner */}
              {safetyResult.isSafe ? (
                <div className="p-4 rounded-lg bg-emerald-50/60 border border-emerald-200 space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-900 block">
                    Valid Safe Execution Sequence Found:
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {safetyResult.safeSequence.map((p, idx) => (
                      <React.Fragment key={p}>
                        <span className="px-3 py-1.5 rounded-md bg-white border border-emerald-300 text-emerald-900 font-mono font-bold text-sm shadow-2xs">
                          {p}
                        </span>
                        {idx < safetyResult.safeSequence.length - 1 && (
                          <ArrowRightIcon size={14} className="text-emerald-600 shrink-0" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-lg bg-rose-50/60 border border-rose-200 space-y-1 text-xs text-rose-800">
                  <span className="font-bold uppercase tracking-wider text-rose-900 block">
                    No Safe Sequence Exists
                  </span>
                  <p>
                    Unmet processes that cannot satisfy their maximum claim:{" "}
                    <strong>[{safetyResult.unmetProcesses.join(", ")}]</strong>.
                  </p>
                </div>
              )}

              {/* Distinction Note */}
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
                <strong>Academic Invariant:</strong> {safetyResult.explanation}
              </div>

              {/* Step-by-Step Table */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Step-by-Step Work and Finish Progression Table
                </h4>
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className="bg-slate-50 text-slate-700 font-sans border-b border-slate-200">
                        <th className="py-2.5 px-3 font-semibold">Step</th>
                        <th className="py-2.5 px-3 font-semibold">Process</th>
                        <th className="py-2.5 px-3 font-semibold">Need Vector</th>
                        <th className="py-2.5 px-3 font-semibold">Work Before</th>
                        <th className="py-2.5 px-3 font-semibold">Allocation</th>
                        <th className="py-2.5 px-3 font-semibold text-emerald-700">Work After</th>
                        <th className="py-2.5 px-3 font-semibold">Finish Vector</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-800">
                      {safetyResult.steps.map((step) => (
                        <tr key={step.stepNumber} className="hover:bg-slate-50/70">
                          <td className="py-2 px-3 font-bold font-sans">{step.stepNumber}</td>
                          <td className="py-2 px-3 font-bold text-blue-900 font-sans">
                            {step.processName}
                          </td>
                          <td className="py-2 px-3">[{step.need.join(", ")}]</td>
                          <td className="py-2 px-3 text-slate-600">[{step.workBefore.join(", ")}]</td>
                          <td className="py-2 px-3 text-slate-600">[{step.allocation.join(", ")}]</td>
                          <td className="py-2 px-3 font-bold text-emerald-800 bg-emerald-50/40">
                            [{step.workAfter.join(", ")}]
                          </td>
                          <td className="py-2 px-3 text-2xs font-sans">
                            [{step.finishVector.map((f) => (f ? "T" : "F")).join(", ")}]
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Dynamic Resource Request Form Card */}
        <div className="lab-card p-6 space-y-4">
          <div className="border-b border-slate-200 pb-3">
            <span className="text-2xs font-bold uppercase tracking-wider text-purple-600 block">
              Resource Request Algorithm
            </span>
            <h2 className="text-lg font-bold text-slate-900 mt-0.5">
              Simulate Dynamic Process Resource Request
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Evaluate whether a process request can be immediately granted without creating a deadlock hazard.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            {/* Target Process */}
            <div className="sm:col-span-3">
              <label htmlFor="req-proc" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Requesting Process:
              </label>
              <select
                id="req-proc"
                value={selectedProcessIdx}
                onChange={(e) => {
                  setSelectedProcessIdx(parseInt(e.target.value));
                  setRequestResult(null);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500 shadow-2xs"
              >
                {state.processNames.map((p, i) => (
                  <option key={p} value={i}>
                    {p} (Need: [{needMatrix[i]?.join(", ")}])
                  </option>
                ))}
              </select>
            </div>

            {/* Request Vector Inputs */}
            <div className="sm:col-span-6 flex flex-wrap items-center gap-3">
              {state.resourceNames.map((rName, j) => (
                <div key={rName} className="flex-1 min-w-[70px]">
                  <label htmlFor={`req-${rName}`} className="block text-xs font-mono font-bold text-slate-700 mb-1">
                    Req({rName}):
                  </label>
                  <input
                    id={`req-${rName}`}
                    type="number"
                    min="0"
                    value={requestVector[j] ?? 0}
                    onChange={(e) => {
                      const val = Math.max(0, parseInt(e.target.value) || 0);
                      const next = [...requestVector];
                      next[j] = val;
                      setRequestVector(next);
                      setRequestResult(null);
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono font-bold text-center text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500 shadow-2xs"
                  />
                </div>
              ))}
            </div>

            {/* Evaluate Button */}
            <div className="sm:col-span-3">
              <button
                type="button"
                onClick={handleEvaluateRequest}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-colors shadow-xs"
              >
                <span>Evaluate Request</span>
              </button>
            </div>
          </div>

          {/* Request Result Display */}
          {requestResult && (
            <div
              className={`p-4 rounded-lg border space-y-3 ${
                requestResult.granted
                  ? "bg-emerald-50/70 border-emerald-300"
                  : "bg-rose-50/70 border-rose-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {requestResult.granted ? (
                    <CheckCircleIcon size={18} className="text-emerald-700" />
                  ) : (
                    <ShieldAlertIcon size={18} className="text-rose-700" />
                  )}
                  <span
                    className={`text-xs font-bold uppercase tracking-wider ${
                      requestResult.granted ? "text-emerald-900" : "text-rose-900"
                    }`}
                  >
                    {requestResult.granted ? "Request Approved & Safe" : "Request Rejected / Denied"}
                  </span>
                </div>

                {requestResult.granted && (
                  <button
                    type="button"
                    onClick={handleApplyGrantedRequest}
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1 text-xs font-semibold transition-colors shadow-2xs"
                  >
                    <span>Commit Allocation Permanently</span>
                  </button>
                )}
              </div>

              <p
                className={`text-xs leading-relaxed ${
                  requestResult.granted ? "text-emerald-800" : "text-rose-800"
                }`}
              >
                {requestResult.reason}
              </p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
