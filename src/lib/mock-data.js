import {
  DEFAULT_ANCHOR_DATE,
  DEFAULT_DAILY_TARGET,
  DEFAULT_TIMEZONE,
  PRIORITIES,
  TASK_STATUS,
} from "./constants.js";
import { addDays, buildLocalCompletionTimestamp } from "./date-utils.js";

export function createInitialSubjects(anchorDateKey = DEFAULT_ANCHOR_DATE) {
  const createdTimestamp = buildLocalCompletionTimestamp(
    addDays(anchorDateKey, -180),
    9,
    0
  );

  return [
    {
      id: "subj-dsa",
      name: "Algorithms & Data Structures",
      description:
        "Graph traversal, dynamic programming, trees, and complexity analysis.",
      color: "#4F7DF3",
      createdAt: createdTimestamp,
      updatedAt: createdTimestamp,
    },
    {
      id: "subj-math",
      name: "Linear Algebra",
      description:
        "Vector spaces, eigenvalues, matrix decompositions, and proofs.",
      color: "#6366F1",
      createdAt: createdTimestamp,
      updatedAt: createdTimestamp,
    },
    {
      id: "subj-os",
      name: "Operating Systems",
      description:
        "Process scheduling, virtual memory, concurrency, and file systems.",
      color: "#34B67A",
      createdAt: createdTimestamp,
      updatedAt: createdTimestamp,
    },
    {
      id: "subj-chem",
      name: "Organic Chemistry",
      description:
        "Reaction mechanisms, stereochemistry, and spectroscopy practice.",
      color: "#F5A623",
      createdAt: createdTimestamp,
      updatedAt: createdTimestamp,
    },
    {
      id: "subj-writing",
      name: "Research & Technical Writing",
      description:
        "Literature summaries, lab reports, and clear technical exposition.",
      color: "#EC78A8",
      createdAt: createdTimestamp,
      updatedAt: createdTimestamp,
    },
  ];
}

/**
 * Generates deterministic, realistic study tasks anchored to `anchorDateKey`.
 * Includes today's tasks, upcoming scheduled tasks, and ~12 months of historical activity.
 */
export function createInitialTasks(anchorDateKey = DEFAULT_ANCHOR_DATE) {
  const tasks = [];
  let seq = 1;

  const pushTask = ({
    title,
    subjectId,
    description = "",
    offsetDays,
    completedOffsetDays = null,
    estimatedMinutes = 45,
    actualMinutes = null,
    priority = PRIORITIES.MEDIUM,
    status = TASK_STATUS.PENDING,
    notes = "",
    completionHour = 16,
  }) => {
    const scheduledDate = addDays(anchorDateKey, offsetDays);
    const createdAt = buildLocalCompletionTimestamp(
      addDays(scheduledDate, -2),
      10,
      15
    );
    const completedDate =
      status === TASK_STATUS.COMPLETED
        ? addDays(
            anchorDateKey,
            completedOffsetDays !== null ? completedOffsetDays : offsetDays
          )
        : null;
    const completedAt = completedDate
      ? buildLocalCompletionTimestamp(completedDate, completionHour, (seq * 7) % 55)
      : null;

    tasks.push({
      id: `task-${String(seq++).padStart(4, "0")}`,
      title,
      subjectId,
      description,
      scheduledDate,
      estimatedMinutes,
      actualMinutes:
        status === TASK_STATUS.COMPLETED
          ? actualMinutes ?? estimatedMinutes
          : actualMinutes,
      priority,
      status,
      notes,
      completedAt,
      createdAt,
      updatedAt: completedAt || createdAt,
    });
  };

  // --- TODAY'S TASKS (2 completed, 3 pending; daily target = 3) ---
  pushTask({
    title: "Solve 4 dynamic programming interval problems",
    subjectId: "subj-dsa",
    description:
      "Focus on bottom-up DP state transitions and space optimization.",
    offsetDays: 0,
    estimatedMinutes: 60,
    actualMinutes: 55,
    priority: PRIORITIES.HIGH,
    status: TASK_STATUS.COMPLETED,
    notes: "Reviewed matrix chain multiplication and burst balloons patterns.",
    completionHour: 10,
  });
  pushTask({
    title: "Eigenvalues & diagonalization problem set",
    subjectId: "subj-math",
    description: "Complete exercises 5.2 through 5.4 from lecture workbook.",
    offsetDays: 0,
    estimatedMinutes: 45,
    actualMinutes: 50,
    priority: PRIORITIES.HIGH,
    status: TASK_STATUS.COMPLETED,
    notes: "Double-checked characteristic polynomial factoring steps.",
    completionHour: 13,
  });
  pushTask({
    title: "Read chapter on virtual memory & page replacement",
    subjectId: "subj-os",
    description:
      "Compare LRU, Clock, and Optimal page replacement algorithms.",
    offsetDays: 0,
    estimatedMinutes: 50,
    priority: PRIORITIES.HIGH,
    status: TASK_STATUS.PENDING,
    notes: "Take summary notes on TLB hit ratio calculations.",
  });
  pushTask({
    title: "Practice SN1 vs SN2 reaction mechanism flashcards",
    subjectId: "subj-chem",
    description:
      "Identify solvent effects, nucleophile strength, and stereochemistry.",
    offsetDays: 0,
    estimatedMinutes: 35,
    priority: PRIORITIES.MEDIUM,
    status: TASK_STATUS.PENDING,
  });
  pushTask({
    title: "Draft outline for weekly lab synthesis summary",
    subjectId: "subj-writing",
    description: "Structure abstract, methodology highlights, and key figures.",
    offsetDays: 0,
    estimatedMinutes: 30,
    priority: PRIORITIES.LOW,
    status: TASK_STATUS.PENDING,
  });

  // --- UPCOMING SCHEDULED TASKS ---
  pushTask({
    title: "Implement Dijkstra & Bellman-Ford benchmark comparison",
    subjectId: "subj-dsa",
    description: "Test sparse vs dense graphs and document runtime curves.",
    offsetDays: 1,
    estimatedMinutes: 75,
    priority: PRIORITIES.HIGH,
    status: TASK_STATUS.PENDING,
  });
  pushTask({
    title: "Orthogonal projections & Gram-Schmidt review",
    subjectId: "subj-math",
    description: "Work through QR factorization examples.",
    offsetDays: 1,
    estimatedMinutes: 45,
    priority: PRIORITIES.MEDIUM,
    status: TASK_STATUS.PENDING,
  });
  pushTask({
    title: "Concurrency lab: mutexes and condition variables",
    subjectId: "subj-os",
    description: "Debug producer-consumer bounded buffer edge cases.",
    offsetDays: 2,
    estimatedMinutes: 60,
    priority: PRIORITIES.HIGH,
    status: TASK_STATUS.PENDING,
  });
  pushTask({
    title: "IR & NMR spectroscopy peak identification quiz",
    subjectId: "subj-chem",
    description: "Analyze 10 unknown organic compound spectra.",
    offsetDays: 3,
    estimatedMinutes: 40,
    priority: PRIORITIES.MEDIUM,
    status: TASK_STATUS.PENDING,
  });
  pushTask({
    title: "Peer-review literature synthesis section",
    subjectId: "subj-writing",
    description: "Tighten citations and check transition clarity.",
    offsetDays: 4,
    estimatedMinutes: 35,
    priority: PRIORITIES.LOW,
    status: TASK_STATUS.PENDING,
  });
  pushTask({
    title: "Mock timed algorithms assessment (90 min)",
    subjectId: "subj-dsa",
    description: "Two medium and one hard graph/DP problem under exam timer.",
    offsetDays: 6,
    estimatedMinutes: 90,
    priority: PRIORITIES.HIGH,
    status: TASK_STATUS.PENDING,
  });
  pushTask({
    title: "Singular Value Decomposition (SVD) intuition notes",
    subjectId: "subj-math",
    description: "Connect geometric interpretation to low-rank approximation.",
    offsetDays: 8,
    estimatedMinutes: 50,
    priority: PRIORITIES.MEDIUM,
    status: TASK_STATUS.PENDING,
  });

  // --- RECENT 5-DAY ACTIVE STREAK (days -1 to -5, each with >= 3 completed tasks) ---
  const recentStreakTitles = [
    ["Binary search on answer space practice", "subj-dsa", 50],
    ["Matrix rank & nullspace worksheet", "subj-math", 45],
    ["CPU scheduling simulator notes", "subj-os", 40],
    ["Alkene addition mechanisms drill", "subj-chem", 35],
    ["Annotated bibliography entries", "subj-writing", 30],
    ["Tries & prefix matching implementation", "subj-dsa", 55],
    ["Determinants & Cramer's rule check", "subj-math", 40],
    ["Deadlock avoidance Banker's algorithm", "subj-os", 45],
    ["Stereoisomer R/S configuration practice", "subj-chem", 40],
    ["Methodology draft revision", "subj-writing", 35],
    ["Segment tree range query walkthrough", "subj-dsa", 60],
    ["Inner product spaces reading", "subj-math", 45],
    ["File system inode structure review", "subj-os", 40],
    ["Carbonyl reactivity comparison chart", "subj-chem", 45],
    ["Technical figures formatting", "subj-writing", 30],
    ["Topological sort & cycle detection", "subj-dsa", 45],
  ];

  // Days -1..-5: 4, 3, 4, 3, 3 completed tasks -> 5-day streak ending yesterday
  const recentCounts = [4, 3, 4, 3, 3];
  let titleCursor = 0;
  recentCounts.forEach((count, idx) => {
    const offset = -(idx + 1);
    for (let j = 0; j < count; j += 1) {
      const [title, subjectId, mins] =
        recentStreakTitles[titleCursor % recentStreakTitles.length];
      titleCursor += 1;
      pushTask({
        title,
        subjectId,
        offsetDays: offset,
        estimatedMinutes: mins,
        actualMinutes: mins + ((j % 3) - 1) * 5,
        priority: j === 0 ? PRIORITIES.HIGH : PRIORITIES.MEDIUM,
        status: TASK_STATUS.COMPLETED,
        completionHour: 11 + j * 2,
      });
    }
  });

  // --- HISTORICAL ACTIVITY OVER LAST ~340 DAYS ---
  // Includes an 11-day productive streak around days -28 to -18 (longestStreak = 11)
  // plus steady varied activity across the last 12 months.
  const subjectIds = [
    "subj-dsa",
    "subj-math",
    "subj-os",
    "subj-chem",
    "subj-writing",
  ];
  const historicalTemplates = [
    "Focused practice session",
    "Problem set review",
    "Concept summary & flashcards",
    "Chapter reading & key examples",
    "Timed quiz & error log",
    "Revision & spaced repetition",
  ];

  // Days -6 to -340
  for (let dayBack = 6; dayBack <= 340; dayBack += 1) {
    let completedCount = 0;

    if (dayBack >= 18 && dayBack <= 28) {
      // 11-day longest streak block
      completedCount = dayBack % 2 === 0 ? 4 : 3;
    } else if (dayBack === 6 || dayBack === 17 || dayBack === 29) {
      // Explicit break days (1 or 2 tasks, below target of 3)
      completedCount = dayBack % 2 === 0 ? 1 : 2;
    } else if (dayBack <= 90) {
      const mod = dayBack % 7;
      if (mod === 0 || mod === 3) completedCount = 3;
      else if (mod === 1 || mod === 5) completedCount = 2;
      else if (mod === 2) completedCount = 4;
      else if (mod === 4) completedCount = 1;
      else completedCount = 0;
    } else {
      // Older months (days 91..340): realistic intermittent study waves
      const wave = (dayBack * 7 + (dayBack % 5) * 3) % 11;
      if (wave <= 2) completedCount = 0;
      else if (wave <= 4) completedCount = 1;
      else if (wave <= 6) completedCount = 2;
      else if (wave <= 9) completedCount = 3;
      else completedCount = 4;
    }

    for (let k = 0; k < completedCount; k += 1) {
      const subj = subjectIds[(dayBack + k) % subjectIds.length];
      const template =
        historicalTemplates[(dayBack + k * 2) % historicalTemplates.length];
      const mins = 30 + ((dayBack + k * 3) % 4) * 15;
      pushTask({
        title: `${template} #${(dayBack % 12) + 1}`,
        subjectId: subj,
        offsetDays: -dayBack,
        estimatedMinutes: mins,
        actualMinutes: mins,
        priority: k === 0 ? PRIORITIES.HIGH : PRIORITIES.MEDIUM,
        status: TASK_STATUS.COMPLETED,
        completionHour: 10 + k * 2,
      });
    }
  }

  // Add a couple of missed/past pending tasks from 2 days ago so completion rate < 100% and realistic
  pushTask({
    title: "Optional bonus proof on spectral theorem",
    subjectId: "subj-math",
    description: "Extra challenge problem from lecture notes.",
    offsetDays: -2,
    estimatedMinutes: 35,
    priority: PRIORITIES.LOW,
    status: TASK_STATUS.PENDING,
  });
  pushTask({
    title: "Review previous exam short-answer rubric",
    subjectId: "subj-os",
    offsetDays: -4,
    estimatedMinutes: 25,
    priority: PRIORITIES.LOW,
    status: TASK_STATUS.PENDING,
  });

  return tasks;
}

export function createInitialSettings() {
  return {
    dailyTarget: DEFAULT_DAILY_TARGET,
    startOfWeek: "MONDAY",
    dateFormat: "MMM D, YYYY",
    timezone: DEFAULT_TIMEZONE,
    appearance: "LIGHT",
  };
}

export function createInitialAppState(anchorDateKey = DEFAULT_ANCHOR_DATE) {
  return {
    subjects: createInitialSubjects(anchorDateKey),
    tasks: createInitialTasks(anchorDateKey),
    settings: createInitialSettings(),
  };
}
