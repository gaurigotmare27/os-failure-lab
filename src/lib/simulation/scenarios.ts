/**
 * OS Failure Lab - Predefined Concurrency Scenarios
 *
 * Deterministic test harnesses demonstrating canonical OS concurrency problems:
 * 1. Shared Counter Race Condition (Lost Update)
 * 2. Two-Thread Deadlock (Circular Wait)
 * 3. Producer-Consumer Problem (Semaphore-based Coordination)
 */

import { Scenario } from "./types";

/**
 * ============================================================================
 * SCENARIO A: Shared Counter Race Condition
 * ============================================================================
 *
 * CONCEPT:
 * When two or more concurrent threads access and mutate shared data without
 * synchronization (e.g. mutex locks), instruction interleaving can lead to
 * inconsistent state.
 *
 * SETUP:
 * - Two threads: Thread A and Thread B.
 * - One shared variable: "counter" (initial value: 0).
 * - Both threads read the counter into a private local register, increment it,
 *   and write it back.
 *
 * SCHEDULE & INTERLEAVING (Round Robin, Quantum = 1 tick):
 * - Tick 1: Thread A executes READ    -> reads counter (0) into Register R1.
 * - Tick 2: Thread B executes READ    -> reads counter (0) into Register R2.
 * - Tick 3: Thread A executes COMPUTE -> increments R1 (0 + 1 = 1).
 * - Tick 4: Thread B executes COMPUTE -> increments R2 (0 + 1 = 1).
 * - Tick 5: Thread A executes WRITE   -> writes R1 (1) to counter.
 * - Tick 6: Thread B executes WRITE   -> writes R2 (1) to counter.
 *
 * EXPECTED OUTCOME:
 * The counter value is 1, even though two increments were performed.
 * Thread B's write overwrote Thread A's increment, producing a classic
 * "Lost Update" race condition. Expected correct value was 2.
 */
export const raceConditionScenario: Scenario = {
  id: "scenario-race-condition",
  name: "Shared Counter Race Condition",
  description:
    "Demonstrates an unsafe data race on a shared counter without mutual exclusion. Both threads read the initial counter value (0) into local registers before either thread commits its write, producing a lost update and an incorrect final result of 1 instead of 2.",
  schedulingPolicy: "ROUND_ROBIN",
  timeQuantum: 1,
  locks: [],
  resources: [],
  sharedVariables: [
    {
      id: "var-counter",
      name: "counter",
      initialValue: 0,
      currentValue: 0,
    },
  ],
  semaphores: [],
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
          id: "op-a-1",
          type: "READ",
          resourceId: "var-counter",
          description: "Thread A reads shared counter into local register R1 (reads 0)",
          duration: 1,
          payload: { targetRegister: "R1", variable: "counter" },
        },
        {
          id: "op-a-2",
          type: "COMPUTE",
          description: "Thread A increments local register R1 (R1 = 0 + 1 = 1)",
          duration: 1,
          payload: { register: "R1", operation: "INCREMENT" },
        },
        {
          id: "op-a-3",
          type: "WRITE",
          resourceId: "var-counter",
          description: "Thread A writes local register R1 value (1) to shared counter",
          duration: 1,
          payload: { sourceRegister: "R1", variable: "counter" },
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
          id: "op-b-1",
          type: "READ",
          resourceId: "var-counter",
          description: "Thread B reads shared counter into local register R2 (reads 0)",
          duration: 1,
          payload: { targetRegister: "R2", variable: "counter" },
        },
        {
          id: "op-b-2",
          type: "COMPUTE",
          description: "Thread B increments local register R2 (R2 = 0 + 1 = 1)",
          duration: 1,
          payload: { register: "R2", operation: "INCREMENT" },
        },
        {
          id: "op-b-3",
          type: "WRITE",
          resourceId: "var-counter",
          description: "Thread B writes local register R2 value (1) to shared counter",
          duration: 1,
          payload: { sourceRegister: "R2", variable: "counter" },
        },
      ],
    },
  ],
};

/**
 * ============================================================================
 * SCENARIO B: Two-Thread Deadlock
 * ============================================================================
 *
 * CONCEPT:
 * A deadlock occurs when a set of threads are blocked because each process is
 * holding a resource and waiting for another resource acquired by some other
 * process (Coffman's Circular Wait condition).
 *
 * SETUP:
 * - Two threads: Thread A and Thread B.
 * - Two mutex locks: Lock A and Lock B.
 * - Thread A acquires Lock A, then requests Lock B.
 * - Thread B acquires Lock B, then requests Lock A.
 *
 * SCHEDULE & INTERLEAVING (Round Robin, Quantum = 1 tick):
 * - Tick 1: Thread A executes ACQUIRE_LOCK -> acquires Lock A (Lock A owner = Thread A).
 * - Tick 2: Thread B executes ACQUIRE_LOCK -> acquires Lock B (Lock B owner = Thread B).
 * - Tick 3: Thread A executes ACQUIRE_LOCK -> requests Lock B -> BLOCKED (held by Thread B).
 * - Tick 4: Thread B executes ACQUIRE_LOCK -> requests Lock A -> BLOCKED (held by Thread A).
 *
 * EXPECTED OUTCOME:
 * Both threads are BLOCKED. Thread A cannot proceed without Lock B, and Thread B
 * cannot proceed without Lock A. Neither thread can release its held lock,
 * producing a permanent circular wait deadlock.
 */
export const deadlockScenario: Scenario = {
  id: "scenario-two-thread-deadlock",
  name: "Two-Thread Deadlock",
  description:
    "Demonstrates Coffman's circular wait condition between two threads acquiring two mutex locks in opposite orders. Thread A acquires Lock A and waits for Lock B, while Thread B acquires Lock B and waits for Lock A, resulting in an unrecoverable deadlock.",
  schedulingPolicy: "ROUND_ROBIN",
  timeQuantum: 1,
  resources: [],
  sharedVariables: [],
  semaphores: [],
  locks: [
    {
      id: "lock-a",
      name: "Lock A",
      ownerThreadId: null,
      waitingQueue: [],
    },
    {
      id: "lock-b",
      name: "Lock B",
      ownerThreadId: null,
      waitingQueue: [],
    },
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
          id: "op-deadlock-a-1",
          type: "ACQUIRE_LOCK",
          resourceId: "lock-a",
          description: "Thread A requests and acquires Lock A",
          duration: 1,
        },
        {
          id: "op-deadlock-a-2",
          type: "ACQUIRE_LOCK",
          resourceId: "lock-b",
          description: "Thread A requests Lock B (blocks if Lock B is held by Thread B)",
          duration: 1,
        },
        {
          id: "op-deadlock-a-3",
          type: "COMPUTE",
          description: "Thread A enters critical section and executes work",
          duration: 1,
        },
        {
          id: "op-deadlock-a-4",
          type: "RELEASE_LOCK",
          resourceId: "lock-b",
          description: "Thread A releases Lock B",
          duration: 1,
        },
        {
          id: "op-deadlock-a-5",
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
          id: "op-deadlock-b-1",
          type: "ACQUIRE_LOCK",
          resourceId: "lock-b",
          description: "Thread B requests and acquires Lock B",
          duration: 1,
        },
        {
          id: "op-deadlock-b-2",
          type: "ACQUIRE_LOCK",
          resourceId: "lock-a",
          description: "Thread B requests Lock A (blocks if Lock A is held by Thread A)",
          duration: 1,
        },
        {
          id: "op-deadlock-b-3",
          type: "COMPUTE",
          description: "Thread B enters critical section and executes work",
          duration: 1,
        },
        {
          id: "op-deadlock-b-4",
          type: "RELEASE_LOCK",
          resourceId: "lock-a",
          description: "Thread B releases Lock A",
          duration: 1,
        },
        {
          id: "op-deadlock-b-5",
          type: "RELEASE_LOCK",
          resourceId: "lock-b",
          description: "Thread B releases Lock B",
          duration: 1,
        },
      ],
    },
  ],
};

/**
 * ============================================================================
 * SCENARIO C: Producer-Consumer Problem
 * ============================================================================
 *
 * CONCEPT:
 * The classical bounded-buffer synchronization problem. A Producer thread
 * inserts data items into a buffer of capacity 1, while a Consumer thread
 * removes them. Semaphores ensure:
 * 1. Mutual exclusion in the critical section (via binary semaphore 'mutex').
 * 2. Producer blocks when buffer is full (via counting semaphore 'empty').
 * 3. Consumer blocks when buffer is empty (via counting semaphore 'full').
 *
 * SETUP:
 * - One Producer thread, one Consumer thread.
 * - Single-slot bounded buffer: variable "buffer" (initial value: 0).
 * - Semaphores:
 *     empty = 1 (1 slot available for insertion)
 *     full  = 0 (0 items available for consumption)
 *     mutex = 1 (binary semaphore guarding critical section)
 *
 * PRODUCER PROTOCOL:
 *   wait(empty) -> wait(mutex) -> write(buffer) -> signal(mutex) -> signal(full)
 *
 * CONSUMER PROTOCOL:
 *   wait(full)  -> wait(mutex) -> read(buffer)  -> signal(mutex) -> signal(empty)
 *
 * EXPECTED OUTCOME:
 * Synchronized thread cooperation. If Consumer runs first, wait(full) causes it
 * to block immediately. Producer runs, writes item, and unblocks Consumer.
 * Neither buffer overflow nor buffer underflow can occur.
 */
export const producerConsumerScenario: Scenario = {
  id: "scenario-producer-consumer",
  name: "Producer-Consumer Problem",
  description:
    "Demonstrates bounded-buffer process synchronization using Dijkstra's semaphores. A Producer and a Consumer coordinate access to a 1-slot buffer using counting semaphores ('empty' and 'full') and a binary semaphore ('mutex') to prevent buffer underflow, overflow, and concurrent access.",
  schedulingPolicy: "ROUND_ROBIN",
  timeQuantum: 1,
  locks: [],
  resources: [],
  sharedVariables: [
    {
      id: "var-buffer",
      name: "buffer",
      initialValue: 0,
      currentValue: 0,
    },
  ],
  semaphores: [
    {
      id: "sem-empty",
      name: "empty",
      initialValue: 1,
      currentValue: 1,
      waitingQueue: [],
    },
    {
      id: "sem-full",
      name: "full",
      initialValue: 0,
      currentValue: 0,
      waitingQueue: [],
    },
    {
      id: "sem-mutex",
      name: "mutex",
      initialValue: 1,
      currentValue: 1,
      waitingQueue: [],
    },
  ],
  threads: [
    {
      id: "thread-producer",
      name: "Producer",
      priority: 1,
      state: "READY",
      currentOperationIndex: 0,
      heldLocks: [],
      waitingReason: null,
      operations: [
        {
          id: "op-prod-1",
          type: "WAIT",
          resourceId: "sem-empty",
          description: "Producer executes wait(empty) -> checks if buffer has empty slot",
          duration: 1,
        },
        {
          id: "op-prod-2",
          type: "WAIT",
          resourceId: "sem-mutex",
          description: "Producer executes wait(mutex) -> enters buffer critical section",
          duration: 1,
        },
        {
          id: "op-prod-3",
          type: "WRITE",
          resourceId: "var-buffer",
          description: "Producer writes produced item (value: 42) into bounded buffer",
          duration: 1,
          payload: { itemValue: 42 },
        },
        {
          id: "op-prod-4",
          type: "SIGNAL",
          resourceId: "sem-mutex",
          description: "Producer executes signal(mutex) -> leaves buffer critical section",
          duration: 1,
        },
        {
          id: "op-prod-5",
          type: "SIGNAL",
          resourceId: "sem-full",
          description: "Producer executes signal(full) -> notifies consumer item is ready",
          duration: 1,
        },
      ],
    },
    {
      id: "thread-consumer",
      name: "Consumer",
      priority: 1,
      state: "READY",
      currentOperationIndex: 0,
      heldLocks: [],
      waitingReason: null,
      operations: [
        {
          id: "op-cons-1",
          type: "WAIT",
          resourceId: "sem-full",
          description: "Consumer executes wait(full) -> blocks if buffer is empty",
          duration: 1,
        },
        {
          id: "op-cons-2",
          type: "WAIT",
          resourceId: "sem-mutex",
          description: "Consumer executes wait(mutex) -> enters buffer critical section",
          duration: 1,
        },
        {
          id: "op-cons-3",
          type: "READ",
          resourceId: "var-buffer",
          description: "Consumer reads item from bounded buffer and empties slot",
          duration: 1,
          payload: { targetRegister: "R1", variable: "buffer", consume: true },
        },
        {
          id: "op-cons-4",
          type: "SIGNAL",
          resourceId: "sem-mutex",
          description: "Consumer executes signal(mutex) -> leaves buffer critical section",
          duration: 1,
        },
        {
          id: "op-cons-5",
          type: "SIGNAL",
          resourceId: "sem-empty",
          description: "Consumer executes signal(empty) -> notifies producer slot is free",
          duration: 1,
        },
      ],
    },
  ],
};

/**
 * ============================================================================
 * SCENARIO D: Readers-Writers Problem (Reader Preference)
 * ============================================================================
 *
 * CONCEPT:
 * Multiple reader threads can read shared data concurrently, but writer threads
 * require exclusive access. No reader or other writer may access the resource
 * while a writer is modifying it.
 *
 * Synchronization:
 * - readerMutex: binary semaphore (1) protecting readerCount.
 * - resource: binary semaphore (1) mutual exclusion lock for the shared data.
 * - readerCount: shared integer tracking active concurrent readers.
 *
 * First reader to arrive locks resource; subsequent readers proceed without locking resource.
 * Last reader to depart unlocks resource, permitting a waiting writer to proceed.
 */
export const readersWritersScenario: Scenario = {
  id: "scenario-readers-writers",
  name: "Readers-Writers Problem (Reader Preference)",
  description:
    "Demonstrates concurrent multi-reader access and exclusive writer synchronization. The first reader acquires the resource semaphore, and the last reader releases it, while a writer thread blocks and waits for readers to vacate the critical section.",
  schedulingPolicy: "ROUND_ROBIN",
  timeQuantum: 3,
  locks: [],
  resources: [],
  sharedVariables: [
    {
      id: "var-sharedData",
      name: "sharedData",
      initialValue: 100,
      currentValue: 100,
    },
    {
      id: "var-readerCount",
      name: "readerCount",
      initialValue: 0,
      currentValue: 0,
    },
  ],
  semaphores: [
    {
      id: "sem-readerMutex",
      name: "readerMutex",
      initialValue: 1,
      currentValue: 1,
      waitingQueue: [],
    },
    {
      id: "sem-resource",
      name: "resource",
      initialValue: 1,
      currentValue: 1,
      waitingQueue: [],
    },
  ],
  threads: [
    {
      id: "thread-reader-1",
      name: "Reader 1",
      priority: 1,
      state: "READY",
      currentOperationIndex: 0,
      heldLocks: [],
      waitingReason: null,
      operations: [
        {
          id: "r1-op-1",
          type: "WAIT",
          resourceId: "sem-readerMutex",
          description: "Reader 1 executes wait(readerMutex) to protect readerCount",
          duration: 1,
        },
        {
          id: "r1-op-2",
          type: "ATOMIC_INCREMENT",
          resourceId: "var-readerCount",
          description: "Reader 1 atomically increments readerCount (0 -> 1)",
          duration: 1,
          payload: { variable: "readerCount" },
        },
        {
          id: "r1-op-3",
          type: "WAIT",
          resourceId: "sem-resource",
          description: "Reader 1 (first reader) executes wait(resource) to lock out writers",
          duration: 1,
          condition: {
            variable: "var-readerCount",
            operator: "EQUALS",
            value: 1,
          },
        },
        {
          id: "r1-op-4",
          type: "SIGNAL",
          resourceId: "sem-readerMutex",
          description: "Reader 1 executes signal(readerMutex)",
          duration: 1,
        },
        {
          id: "r1-op-5",
          type: "READ",
          resourceId: "var-sharedData",
          description: "Reader 1 reads sharedData concurrently with other readers",
          duration: 1,
          payload: { targetRegister: "R1", variable: "sharedData" },
        },
        {
          id: "r1-op-6",
          type: "WAIT",
          resourceId: "sem-readerMutex",
          description: "Reader 1 executes wait(readerMutex) before updating readerCount",
          duration: 1,
        },
        {
          id: "r1-op-7",
          type: "ATOMIC_DECREMENT",
          resourceId: "var-readerCount",
          description: "Reader 1 atomically decrements readerCount",
          duration: 1,
          payload: { variable: "readerCount" },
        },
        {
          id: "r1-op-8",
          type: "SIGNAL",
          resourceId: "sem-resource",
          description: "Reader 1 conditional signal(resource) (only if last reader: readerCount == 0)",
          duration: 1,
          condition: {
            variable: "var-readerCount",
            operator: "EQUALS",
            value: 0,
          },
        },
        {
          id: "r1-op-9",
          type: "SIGNAL",
          resourceId: "sem-readerMutex",
          description: "Reader 1 executes signal(readerMutex)",
          duration: 1,
        },
      ],
    },
    {
      id: "thread-reader-2",
      name: "Reader 2",
      priority: 1,
      state: "READY",
      currentOperationIndex: 0,
      heldLocks: [],
      waitingReason: null,
      operations: [
        {
          id: "r2-op-1",
          type: "WAIT",
          resourceId: "sem-readerMutex",
          description: "Reader 2 executes wait(readerMutex) to protect readerCount",
          duration: 1,
        },
        {
          id: "r2-op-2",
          type: "ATOMIC_INCREMENT",
          resourceId: "var-readerCount",
          description: "Reader 2 atomically increments readerCount (1 -> 2)",
          duration: 1,
          payload: { variable: "readerCount" },
        },
        {
          id: "r2-op-3",
          type: "WAIT",
          resourceId: "sem-resource",
          description: "Reader 2 conditional wait(resource) (skips if readerCount != 1)",
          duration: 1,
          condition: {
            variable: "var-readerCount",
            operator: "EQUALS",
            value: 1,
          },
        },
        {
          id: "r2-op-4",
          type: "SIGNAL",
          resourceId: "sem-readerMutex",
          description: "Reader 2 executes signal(readerMutex)",
          duration: 1,
        },
        {
          id: "r2-op-5",
          type: "READ",
          resourceId: "var-sharedData",
          description: "Reader 2 reads sharedData concurrently with Reader 1",
          duration: 1,
          payload: { targetRegister: "R1", variable: "sharedData" },
        },
        {
          id: "r2-op-6",
          type: "WAIT",
          resourceId: "sem-readerMutex",
          description: "Reader 2 executes wait(readerMutex) before updating readerCount",
          duration: 1,
        },
        {
          id: "r2-op-7",
          type: "ATOMIC_DECREMENT",
          resourceId: "var-readerCount",
          description: "Reader 2 atomically decrements readerCount",
          duration: 1,
          payload: { variable: "readerCount" },
        },
        {
          id: "r2-op-8",
          type: "SIGNAL",
          resourceId: "sem-resource",
          description: "Reader 2 (last reader) executes signal(resource) to release writer",
          duration: 1,
          condition: {
            variable: "var-readerCount",
            operator: "EQUALS",
            value: 0,
          },
        },
        {
          id: "r2-op-9",
          type: "SIGNAL",
          resourceId: "sem-readerMutex",
          description: "Reader 2 executes signal(readerMutex)",
          duration: 1,
        },
      ],
    },
    {
      id: "thread-writer",
      name: "Writer",
      priority: 1,
      state: "READY",
      currentOperationIndex: 0,
      heldLocks: [],
      waitingReason: null,
      operations: [
        {
          id: "w-op-1",
          type: "WAIT",
          resourceId: "sem-resource",
          description: "Writer executes wait(resource) -> blocks while readers are active",
          duration: 1,
        },
        {
          id: "w-op-2",
          type: "WRITE",
          resourceId: "var-sharedData",
          description: "Writer modifies sharedData exclusively (sets to 999)",
          duration: 1,
          payload: { variable: "sharedData", value: 999 },
        },
        {
          id: "w-op-3",
          type: "SIGNAL",
          resourceId: "sem-resource",
          description: "Writer executes signal(resource) -> releases exclusive resource lock",
          duration: 1,
        },
      ],
    },
  ],
};

/**
 * ============================================================================
 * SCENARIO E: Thread Starvation & Priority Aging
 * ============================================================================
 *
 * CONCEPT:
 * Demonstrates CPU starvation where a low-priority thread is repeatedly bypassed
 * in favor of higher-priority threads under strict Priority scheduling.
 *
 * Priority Convention (Concurrency Engine):
 * Higher integer = higher priority.
 * - High Priority Task 1: Priority 5
 * - High Priority Task 2: Priority 5
 * - Low Priority Worker:  Priority 1
 *
 * Priority Aging:
 * When enabled, the low-priority worker's effective priority gradually increases
 * based on its accumulated READY waiting time, preventing indefinite starvation.
 */
export const starvationScenario: Scenario = {
  id: "scenario-starvation",
  name: "Thread Starvation & Priority Aging",
  description:
    "Demonstrates thread starvation where a low-priority thread is repeatedly bypassed in favor of higher-priority threads under strict priority scheduling. With dynamic priority aging enabled, the starved thread's effective priority gradually elevates, restoring fairness.",
  schedulingPolicy: "PRIORITY",
  locks: [],
  resources: [],
  sharedVariables: [
    {
      id: "var-processedTasks",
      name: "processedTasks",
      initialValue: 0,
      currentValue: 0,
    },
  ],
  semaphores: [],
  threads: [
    {
      id: "thread-high-1",
      name: "High-Priority Task 1",
      priority: 5,
      state: "READY",
      currentOperationIndex: 0,
      heldLocks: [],
      waitingReason: null,
      operations: [
        {
          id: "h1-op-1",
          type: "COMPUTE",
          description: "Task 1 executes intensive compute batch 1",
          duration: 2,
          payload: { register: "R1", operation: "INCREMENT" },
        },
        {
          id: "h1-op-2",
          type: "WRITE",
          resourceId: "var-processedTasks",
          description: "Task 1 commits batch update to processedTasks",
          duration: 1,
          payload: { variable: "processedTasks", sourceRegister: "R1" },
        },
        {
          id: "h1-op-3",
          type: "COMPUTE",
          description: "Task 1 executes intensive compute batch 2",
          duration: 2,
          payload: { register: "R1", operation: "INCREMENT" },
        },
        {
          id: "h1-op-4",
          type: "WRITE",
          resourceId: "var-processedTasks",
          description: "Task 1 commits final batch update to processedTasks",
          duration: 1,
          payload: { variable: "processedTasks", sourceRegister: "R1" },
        },
      ],
    },
    {
      id: "thread-high-2",
      name: "High-Priority Task 2",
      priority: 5,
      state: "READY",
      currentOperationIndex: 0,
      heldLocks: [],
      waitingReason: null,
      operations: [
        {
          id: "h2-op-1",
          type: "COMPUTE",
          description: "Task 2 executes intensive compute batch 1",
          duration: 2,
          payload: { register: "R1", operation: "INCREMENT" },
        },
        {
          id: "h2-op-2",
          type: "WRITE",
          resourceId: "var-processedTasks",
          description: "Task 2 commits batch update to processedTasks",
          duration: 1,
          payload: { variable: "processedTasks", sourceRegister: "R1" },
        },
        {
          id: "h2-op-3",
          type: "COMPUTE",
          description: "Task 2 executes intensive compute batch 2",
          duration: 2,
          payload: { register: "R1", operation: "INCREMENT" },
        },
        {
          id: "h2-op-4",
          type: "WRITE",
          resourceId: "var-processedTasks",
          description: "Task 2 commits final batch update to processedTasks",
          duration: 1,
          payload: { variable: "processedTasks", sourceRegister: "R1" },
        },
      ],
    },
    {
      id: "thread-low",
      name: "Low-Priority Worker",
      priority: 1,
      state: "READY",
      currentOperationIndex: 0,
      heldLocks: [],
      waitingReason: null,
      operations: [
        {
          id: "low-op-1",
          type: "COMPUTE",
          description: "Low-priority worker processes background task",
          duration: 1,
          payload: { register: "R1", operation: "INCREMENT" },
        },
        {
          id: "low-op-2",
          type: "WRITE",
          resourceId: "var-processedTasks",
          description: "Low-priority worker commits background results",
          duration: 1,
          payload: { variable: "processedTasks", sourceRegister: "R1" },
        },
      ],
    },
  ],
};

/**
 * Starter scenarios collection for laboratory experiments.
 */
export const starterScenarios: Scenario[] = [
  raceConditionScenario,
  deadlockScenario,
  producerConsumerScenario,
  readersWritersScenario,
  starvationScenario,
];
