import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  diffDays,
  formatDisplayDate,
  getWeekDates,
  isValidDateKey,
  toDateKeyInTimezone,
} from "../../src/lib/date-utils.js";
import {
  filterTasks,
  getDashboardStats,
  isTaskOverdue,
  sortTasks,
  validateSubjectInput,
  validateTaskInput,
} from "../../src/lib/task-utils.js";
import {
  expandRestDaysToDateMap,
  findOverlappingRestDay,
  validateRestDayInput,
} from "../../src/lib/rest-day-utils.js";
import {
  calculateStreakMetrics,
  getCompletedCountsByDate,
} from "../../src/lib/streak-utils.js";
import {
  buildActivityHeatmap,
  computeAnalyticsData,
} from "../../src/lib/analytics-utils.js";
import {
  normalizeEmail,
  normalizeUsername,
  sanitizeRedirectPath,
  validateEmailFormat,
  validatePasswordPolicy,
  validateUsernameFormat,
} from "../../src/lib/validation.js";
import {
  expandEventDates,
  filterEvents,
  formatEventTimeRange,
  getEventDisplayState,
  getUpcomingDashboardEvents,
  groupEventsByDate,
  isEventOverdue,
  validateEventInput,
} from "../../src/lib/event-utils.js";
import {
  filterQuickTasks,
  getDashboardQuickTasks,
  getQuickTaskCounts,
  groupQuickTasksByDate,
  isQuickTaskDueToday,
  isQuickTaskOverdue,
  isQuickTaskUpcoming,
  sortQuickTasks,
  validateQuickTaskInput,
} from "../../src/lib/quick-task-utils.js";

describe("date-utils & timezone boundaries", () => {
  it("validates calendar date keys including leap years", () => {
    assert.equal(isValidDateKey("2024-02-29"), true);
    assert.equal(isValidDateKey("2025-02-29"), false);
    assert.equal(isValidDateKey("2026-13-01"), false);
    assert.equal(isValidDateKey("2026-12-15"), true);
  });

  it("handles month, year, and leap-year addDays/diffDays transitions", () => {
    assert.equal(addDays("2024-02-28", 1), "2024-02-29");
    assert.equal(addDays("2024-02-29", 1), "2024-03-01");
    assert.equal(addDays("2025-02-28", 1), "2025-03-01");
    assert.equal(addDays("2025-12-31", 1), "2026-01-01");
    assert.equal(diffDays("2026-01-02", "2025-12-31"), 2);
  });

  it("maps UTC timestamps accurately across timezones near midnight & DST", () => {
    // 2026-12-15T19:00:00Z = 2026-12-16 00:30 IST (+05:30) / 2026-12-15 14:00 EST (-05:00)
    const utcInstant = "2026-12-15T19:00:00.000Z";
    assert.equal(toDateKeyInTimezone(utcInstant, "Asia/Kolkata"), "2026-12-16");
    assert.equal(toDateKeyInTimezone(utcInstant, "UTC"), "2026-12-15");
    assert.equal(toDateKeyInTimezone(utcInstant, "America/New_York"), "2026-12-15");

    // Early morning UTC (04:30Z) on US DST spring-forward date (2026-03-08)
    const dstInstant = "2026-03-08T04:30:00.000Z";
    assert.equal(toDateKeyInTimezone(dstInstant, "America/New_York"), "2026-03-07");
    assert.equal(toDateKeyInTimezone(dstInstant, "UTC"), "2026-03-08");
  });

  it("aligns weeks properly for Monday vs Sunday startOfWeek", () => {
    // 2026-12-16 is a Wednesday
    const monWeek = getWeekDates("2026-12-16", "MONDAY");
    const sunWeek = getWeekDates("2026-12-16", "SUNDAY");
    assert.equal(monWeek[0], "2026-12-14");
    assert.equal(monWeek[6], "2026-12-20");
    assert.equal(sunWeek[0], "2026-12-13");
    assert.equal(sunWeek[6], "2026-12-19");
    assert.equal(formatDisplayDate("2026-12-15", "DD/MM/YYYY"), "15/12/2026");
  });
});

describe("task-utils validation & filtering", () => {
  const subjects = [{ id: "sub-1", name: "Algorithms" }];

  it("validates task payloads and unassigned tasks", () => {
    const valid = validateTaskInput(
      {
        title: "Solve DP problems",
        subjectId: null,
        scheduledDate: "2026-12-15",
        estimatedMinutes: 45,
        priority: "HIGH",
      },
      subjects,
      { allowUnassigned: true }
    );
    assert.equal(valid.isValid, true);

    const bad = validateTaskInput(
      {
        title: "   ",
        subjectId: "missing-id",
        scheduledDate: "2025-02-29",
        estimatedMinutes: -10,
        priority: "URGENT",
      },
      subjects
    );
    assert.equal(bad.isValid, false);
    assert.ok(bad.errors.title);
    assert.ok(bad.errors.subjectId);
    assert.ok(bad.errors.scheduledDate);
    assert.ok(bad.errors.estimatedMinutes);
    assert.ok(bad.errors.priority);
  });

  it("enforces case-insensitive subject name uniqueness", () => {
    const dup = validateSubjectInput(
      { name: "  algorithms ", color: "#4F7DF3" },
      subjects
    );
    assert.equal(dup.isValid, false);
    assert.ok(dup.errors.name);

    const sameEdit = validateSubjectInput(
      { name: "Algorithms", color: "#4F7DF3" },
      subjects,
      "sub-1"
    );
    assert.equal(sameEdit.isValid, true);
  });

  it("computes overdue, dashboard stats, and filters accurately", () => {
    const tasks = [
      {
        id: "t1",
        title: "Review Trees",
        subjectId: "sub-1",
        scheduledDate: "2026-12-15",
        estimatedMinutes: 30,
        priority: "HIGH",
        status: "COMPLETED",
      },
      {
        id: "t2",
        title: "Read Chapter 4",
        subjectId: null,
        scheduledDate: "2026-12-15",
        estimatedMinutes: 45,
        priority: "LOW",
        status: "PENDING",
      },
      {
        id: "t3",
        title: "Yesterday Quiz",
        subjectId: "sub-1",
        scheduledDate: "2026-12-14",
        estimatedMinutes: 20,
        priority: "MEDIUM",
        status: "PENDING",
      },
    ];
    assert.equal(isTaskOverdue(tasks[2], "2026-12-15"), true);
    assert.equal(isTaskOverdue(tasks[1], "2026-12-15"), false);

    const stats = getDashboardStats(tasks, "2026-12-15");
    assert.equal(stats.totalToday, 2);
    assert.equal(stats.completedTodayScheduled, 1);
    assert.equal(stats.remainingToday, 1);
    assert.equal(stats.completionRate, 50);
    assert.equal(stats.overdueCount, 1);

    const filtered = sortTasks(
      filterTasks(tasks, {
        status: "PENDING",
        subjectId: "UNASSIGNED",
      }),
      "priority"
    );
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].id, "t2");
  });
});

describe("rest-day-utils validation & expansion", () => {
  it("blocks retroactive, inverted, >730d, and overlapping rest periods", () => {
    const existing = [
      { id: "r1", startDate: "2026-12-20", endDate: "2026-12-22", reason: "Trip" },
    ];

    const retro = validateRestDayInput(
      { startDate: "2026-12-14", endDate: "2026-12-15" },
      "2026-12-15"
    );
    assert.equal(retro.isValid, false);
    assert.ok(retro.errors.startDate);

    const overlap = validateRestDayInput(
      { startDate: "2026-12-21", endDate: "2026-12-25" },
      "2026-12-15",
      { allRestDays: existing }
    );
    assert.equal(overlap.isValid, false);
    assert.ok(overlap.errors.overlap);
    assert.ok(findOverlappingRestDay(existing, "2026-12-22", "2026-12-24"));

    const selfUpdate = validateRestDayInput(
      { startDate: "2026-12-20", endDate: "2026-12-24", reason: "Extended" },
      "2026-12-15",
      { existingRestDay: existing[0], allRestDays: existing }
    );
    assert.equal(selfUpdate.isValid, true);

    const expanded = expandRestDaysToDateMap([existing[0]]);
    assert.equal(expanded.size, 3);
    assert.equal(expanded.has("2026-12-21"), true);
  });
});

describe("streak-utils & analytics-utils", () => {
  it("maintains streaks across leap-year and rest periods without inflating counts", () => {
    const activities = [
      { activityDate: "2024-02-28", completedTaskCount: 3, targetTasks: 3, achieved: true },
      { activityDate: "2024-02-29", completedTaskCount: 3, targetTasks: 3, achieved: true },
      { activityDate: "2024-03-03", completedTaskCount: 4, targetTasks: 3, achieved: true },
    ];
    const restDays = [
      { id: "r1", startDate: "2024-03-01", endDate: "2024-03-02", reason: "Break" },
    ];
    const res = calculateStreakMetrics(
      [],
      "2024-03-03",
      3,
      "Asia/Kolkata",
      activities,
      restDays
    );
    assert.equal(res.currentStreak, 3);
    assert.equal(res.longestStreak, 3);
    assert.equal(res.totalProductiveDays, 3);
    assert.equal(res.goalProgressPercent, 100);
  });

  it("preserves historical targets across year boundaries and breaks on missed days", () => {
    const activities = [
      { activityDate: "2025-12-30", completedTaskCount: 2, targetTasks: 2, achieved: true },
      { activityDate: "2025-12-31", completedTaskCount: 2, targetTasks: 2, achieved: true },
      // 2026-01-01 missed!
      { activityDate: "2026-01-02", completedTaskCount: 4, targetTasks: 4, achieved: true },
    ];
    const res = calculateStreakMetrics([], "2026-01-03", 5, "UTC", activities, []);
    assert.equal(res.currentStreak, 1);
    assert.equal(res.longestStreak, 2);
    assert.equal(res.totalProductiveDays, 3);
  });

  it("caps progress at 100%, excludes rest days from empty streaks, and aggregates by timezone", () => {
    const tasks = [
      {
        id: "t1",
        title: "Late night IST",
        scheduledDate: "2026-12-16",
        status: "COMPLETED",
        completedAt: "2026-12-15T19:00:00.000Z", // Dec 16 in IST
        estimatedMinutes: 30,
        subjectId: null,
      },
    ];
    const counts = getCompletedCountsByDate(tasks, "Asia/Kolkata");
    assert.equal(counts.get("2026-12-16"), 1);

    const emptyRest = calculateStreakMetrics(
      [],
      "2026-12-16",
      3,
      "Asia/Kolkata",
      [],
      [{ id: "r1", startDate: "2026-12-16", endDate: "2026-12-18" }]
    );
    assert.equal(emptyRest.currentStreak, 0);
    assert.equal(emptyRest.isTodayRestDay, true);
    assert.equal(emptyRest.remainingForGoal, 0);

    const overTarget = calculateStreakMetrics(
      Array.from({ length: 5 }, (_, i) => ({
        id: `t${i}`,
        scheduledDate: "2026-12-16",
        status: "COMPLETED",
        completedAt: "2026-12-16T08:00:00.000Z",
      })),
      "2026-12-16",
      3,
      "UTC"
    );
    assert.equal(overTarget.completedToday, 5);
    assert.equal(overTarget.goalProgressPercent, 100);
    assert.equal(overTarget.goalMet, true);
  });

  it("builds empty analytics cleanly and maps heatmap rest/productive states", () => {
    const empty = computeAnalyticsData({
      tasks: [],
      subjects: [],
      todayKey: "2026-12-15",
      range: "30d",
      dailyTarget: 3,
      timezone: "Asia/Kolkata",
      startOfWeek: "MONDAY",
      activities: [],
      restDays: [],
    });
    assert.equal(empty.hasAnyData, false);
    assert.equal(empty.totalCompletedTasks, 0);

    const heatmap = buildActivityHeatmap({
      tasks: [],
      todayKey: "2026-12-15",
      dailyTarget: 3,
      timezone: "Asia/Kolkata",
      startOfWeek: "MONDAY",
      activities: [
        { activityDate: "2026-12-14", completedTaskCount: 3, targetTasks: 3, achieved: true },
      ],
      restDays: [{ id: "r", startDate: "2026-12-15", endDate: "2026-12-15", reason: "Rest" }],
    });
    const cells = heatmap.weeks.flat();
    assert.equal(cells.find((c) => c.dateKey === "2026-12-14").isProductive, true);
    assert.equal(cells.find((c) => c.dateKey === "2026-12-15").isRestDay, true);
    assert.equal(cells.find((c) => c.dateKey === "2026-12-15").isProductive, false);
  });
});

describe("validation.js auth rules", () => {
  it("normalizes and enforces username, email, password, and redirect safety", () => {
    assert.equal(normalizeUsername("  Alex.Dev  "), "alex.dev");
    assert.equal(normalizeEmail("  Alex@Example.COM "), "alex@example.com");
    assert.ok(validateUsernameFormat("admin"));
    assert.ok(validateUsernameFormat("a..b"));
    assert.equal(validateUsernameFormat("alex_dev-01"), null);
    assert.ok(validateEmailFormat("bad-email"));
    assert.equal(validateEmailFormat("ok@example.com"), null);
    assert.ok(validatePasswordPolicy("Short1!"));
    assert.ok(validatePasswordPolicy("password123456"));
    assert.equal(validatePasswordPolicy("StrongStudyPass#2026"), null);
    assert.equal(sanitizeRedirectPath("//evil.com", "/dashboard"), "/dashboard");
    assert.equal(sanitizeRedirectPath("https://evil.com", "/dashboard"), "/dashboard");
    assert.equal(sanitizeRedirectPath("/planner?view=week", "/dashboard"), "/planner?view=week");
  });
});

describe("event-utils calendar events, multi-day & overdue rules", () => {
  const subjects = [{ id: "s1", name: "Mathematics" }];

  it("validates all-day, same-day times, multi-day midnight crossing, and date spans", () => {
    const validAllDay = validateEventInput(
      {
        title: "Midterm Exam",
        category: "EXAM",
        startDate: "2027-01-15",
        isAllDay: true,
        subjectId: "s1",
      },
      subjects
    );
    assert.equal(validAllDay.isValid, true);
    assert.equal(validAllDay.normalized.endDate, "2027-01-15");
    assert.equal(validAllDay.normalized.startTime, null);

    const badSameDayTime = validateEventInput(
      {
        title: "Bad Time Event",
        category: "MEETING",
        startDate: "2027-01-15",
        endDate: "2027-01-15",
        isAllDay: false,
        startTime: "14:00",
        endTime: "10:00",
      },
      subjects
    );
    assert.equal(badSameDayTime.isValid, false);
    assert.ok(badSameDayTime.errors.endTime);

    const midnightCross = validateEventInput(
      {
        title: "Overnight Hackathon",
        category: "COLLEGE_EVENT",
        startDate: "2026-12-31",
        endDate: "2027-01-01",
        isAllDay: false,
        startTime: "22:00",
        endTime: "02:00",
      },
      subjects
    );
    assert.equal(midnightCross.isValid, true);

    const badDateRange = validateEventInput(
      {
        title: "Inverted Dates",
        category: "OTHER",
        startDate: "2027-01-20",
        endDate: "2027-01-18",
      },
      subjects
    );
    assert.equal(badDateRange.isValid, false);
    assert.ok(badDateRange.errors.endDate);
  });

  it("expands multi-day events across month/year boundaries into date buckets", () => {
    const ev = {
      id: "e1",
      title: "Winter Project Sprint",
      category: "PROJECT_DEADLINE",
      startDate: "2026-12-30",
      endDate: "2027-01-02",
      isAllDay: true,
      status: "PENDING",
    };
    const dates = expandEventDates(ev);
    assert.deepEqual(dates, [
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
    const byDate = groupEventsByDate([ev]);
    assert.equal(byDate.get("2026-12-31").length, 1);
    assert.equal(byDate.get("2027-01-01").length, 1);
  });

  it("distinguishes overdue deadlines from past exams/personal events and filters upcoming events", () => {
    const todayKey = "2026-12-15";
    const pastAssignment = {
      id: "e-assg",
      title: "Java Assignment",
      category: "ASSIGNMENT_DEADLINE",
      startDate: "2026-12-13",
      endDate: "2026-12-13",
      status: "PENDING",
      isAllDay: true,
    };
    const pastExam = {
      id: "e-exam",
      title: "OS Exam",
      category: "EXAM",
      startDate: "2026-12-10",
      endDate: "2026-12-10",
      status: null,
      isAllDay: false,
      startTime: "10:00",
      endTime: "13:00",
    };
    const completedProject = {
      id: "e-proj",
      title: "Completed Capstone",
      category: "PROJECT_DEADLINE",
      startDate: "2026-12-18",
      endDate: "2026-12-18",
      status: "COMPLETED",
      isAllDay: true,
    };
    const futurePersonal = {
      id: "e-pers",
      title: "Dentist",
      category: "PERSONAL",
      startDate: "2026-12-20",
      endDate: "2026-12-20",
      status: null,
      isAllDay: false,
      startTime: "15:30",
      endTime: null,
    };

    assert.equal(isEventOverdue(pastAssignment, todayKey), true);
    assert.equal(getEventDisplayState(pastAssignment, todayKey), "OVERDUE");
    assert.equal(isEventOverdue(pastExam, todayKey), false);
    assert.equal(getEventDisplayState(pastExam, todayKey), "PAST");
    assert.equal(
      formatEventTimeRange(pastExam, "Asia/Kolkata", { includeTimezone: true }).includes("10:00 AM"),
      true
    );

    const upcoming = getUpcomingDashboardEvents(
      [futurePersonal, completedProject, pastAssignment, pastExam],
      todayKey,
      5
    );
    assert.deepEqual(
      upcoming.map((e) => e.id),
      ["e-assg", "e-pers"]
    );
    assert.equal(upcoming[0].isOverdue, true);
    assert.equal(upcoming[1].daysRemaining, 5);

    const overdueFiltered = filterEvents(
      [pastAssignment, pastExam, futurePersonal, completedProject],
      { eventStatus: "OVERDUE", search: "java" },
      todayKey
    );
    assert.equal(overdueFiltered.length, 1);
    assert.equal(overdueFiltered[0].id, "e-assg");
  });
});

describe("quick-task-utils 2.0 validation, classification, sorting & calendar mapping", () => {
  it("requires valid dueDate and validates title, priority, and category", () => {
    // Missing, empty, null, and invalid due dates must all be rejected
    for (const badDate of [undefined, null, "", "   ", "2025-02-29", "16-12-2026"]) {
      const res = validateQuickTaskInput({
        title: "Buy notebooks",
        dueDate: badDate,
      });
      assert.equal(res.isValid, false);
      assert.ok(res.errors.dueDate);
    }

    // Valid dated input with defaults
    const minValid = validateQuickTaskInput({
      title: "Buy notebooks",
      dueDate: "2026-12-20",
    });
    assert.equal(minValid.isValid, true);
    assert.equal(minValid.normalized.dueDate, "2026-12-20");
    assert.equal(minValid.normalized.priority, "MEDIUM");
    assert.equal(minValid.normalized.category, "PERSONAL");

    for (const cat of ["PERSONAL", "CALLS", "SHOPPING", "ERRANDS", "FINANCE", "OTHER"]) {
      for (const prio of ["HIGH", "MEDIUM", "LOW"]) {
        const res = validateQuickTaskInput({
          title: `Task ${cat}`,
          description: "Quick errand details",
          dueDate: "2026-12-20",
          category: cat,
          priority: prio,
        });
        assert.equal(res.isValid, true);
      }
    }

    const bad = validateQuickTaskInput({
      title: "   ",
      dueDate: "2025-02-29",
      priority: "URGENT",
      category: "WORK",
    });
    assert.equal(bad.isValid, false);
    assert.ok(bad.errors.title);
    assert.ok(bad.errors.dueDate);
    assert.ok(bad.errors.priority);
    assert.ok(bad.errors.category);
  });

  it("classifies overdue, due today, upcoming, completed, and reopened quick tasks", () => {
    const todayKey = "2026-12-16";
    const yesterday = { status: "PENDING", dueDate: "2026-12-15" };
    const today = { status: "PENDING", dueDate: "2026-12-16" };
    const tomorrow = { status: "PENDING", dueDate: "2026-12-17" };
    const completedPast = { status: "COMPLETED", dueDate: "2026-12-10", completedAt: "2026-12-16T01:00:00Z" };

    assert.equal(isQuickTaskOverdue(yesterday, todayKey), true);
    assert.equal(isQuickTaskDueToday(today, todayKey), true);
    assert.equal(isQuickTaskUpcoming(tomorrow, todayKey), true);
    assert.equal(isQuickTaskOverdue(today, todayKey), false);
    assert.equal(isQuickTaskOverdue(completedPast, todayKey), false);

    // Reopening a past due item makes it overdue again; moving its dueDate updates classification
    const reopened = { ...completedPast, status: "PENDING", completedAt: null };
    assert.equal(isQuickTaskOverdue(reopened, todayKey), true);
    const rescheduledToday = { ...reopened, dueDate: todayKey };
    assert.equal(isQuickTaskOverdue(rescheduledToday, todayKey), false);
    assert.equal(isQuickTaskDueToday(rescheduledToday, todayKey), true);
  });

  it("orders Overdue -> Due Today -> Upcoming, and High -> Medium -> Low within each date", () => {
    const todayKey = "2026-12-16";
    const items = [
      { id: "up-high", title: "Renew pass", status: "PENDING", dueDate: "2026-12-20", priority: "HIGH", category: "ERRANDS", createdAt: "2026-12-16T01:00:00Z" },
      { id: "up-med", title: "Book ticket", status: "PENDING", dueDate: "2026-12-20", priority: "MEDIUM", category: "PERSONAL", createdAt: "2026-12-16T02:00:00Z" },
      { id: "up-low", title: "Recycle papers", status: "PENDING", dueDate: "2026-12-20", priority: "LOW", category: "OTHER", createdAt: "2026-12-16T03:00:00Z" },
      { id: "today-low", title: "Water plants", status: "PENDING", dueDate: "2026-12-16", priority: "LOW", category: "PERSONAL", createdAt: "2026-12-16T01:00:00Z" },
      { id: "today-med", title: "Buy milk", status: "PENDING", dueDate: "2026-12-16", priority: "MEDIUM", category: "SHOPPING", createdAt: "2026-12-16T01:00:00Z" },
      { id: "today-high", title: "Submit form", status: "PENDING", dueDate: "2026-12-16", priority: "HIGH", category: "ERRANDS", createdAt: "2026-12-16T01:00:00Z" },
      { id: "overdue-low", title: "Pay electricity bill", status: "PENDING", dueDate: "2026-12-14", priority: "LOW", category: "FINANCE", createdAt: "2026-12-16T01:00:00Z" },
      { id: "done", title: "Completed item", status: "COMPLETED", dueDate: "2026-12-14", priority: "HIGH", category: "PERSONAL", completedAt: "2026-12-16T03:00:00Z" },
    ];

    const sorted = sortQuickTasks(items, todayKey);
    assert.deepEqual(
      sorted.map((x) => x.id),
      [
        "overdue-low",
        "today-high",
        "today-med",
        "today-low",
        "up-high",
        "up-med",
        "up-low",
        "done",
      ]
    );

    const dash = getDashboardQuickTasks(items, todayKey, 5);
    assert.equal(dash.pendingCount, 7);
    assert.equal(dash.overdueCount, 1);
    assert.deepEqual(
      dash.items.map((x) => x.id),
      ["overdue-low", "today-high", "today-med", "today-low", "up-high"]
    );

    const counts = getQuickTaskCounts(items, todayKey);
    assert.deepEqual(counts, {
      total: 8,
      pending: 7,
      overdue: 1,
      dueToday: 3,
      upcoming: 3,
      completed: 1,
    });

    const searchOverdue = filterQuickTasks(
      items,
      { status: "OVERDUE", category: "FINANCE", search: "bill" },
      todayKey
    );
    assert.equal(searchOverdue.length, 1);
    assert.equal(searchOverdue[0].id, "overdue-low");
  });

  it("maps quick tasks strictly to their exact dueDate in calendar buckets across all priorities and completed items", () => {
    const todayKey = "2026-12-16";
    const items = [
      { id: "q-low", title: "Low", status: "PENDING", dueDate: "2026-12-18", priority: "LOW", category: "OTHER" },
      { id: "q-high", title: "High", status: "PENDING", dueDate: "2026-12-18", priority: "HIGH", category: "CALLS" },
      { id: "q-med", title: "Med", status: "PENDING", dueDate: "2026-12-18", priority: "MEDIUM", category: "SHOPPING" },
      { id: "q-done", title: "Done", status: "COMPLETED", dueDate: "2026-12-18", priority: "HIGH", category: "PERSONAL", completedAt: "2026-12-16T05:00:00Z" },
    ];

    const grouped = groupQuickTasksByDate(items, todayKey);
    assert.equal(grouped.get("2026-12-17"), undefined);
    assert.equal(grouped.get("2026-12-19"), undefined);
    assert.deepEqual(
      grouped.get("2026-12-18").map((x) => x.id),
      ["q-high", "q-med", "q-low", "q-done"]
    );

    // Moving a quick task's dueDate moves it cleanly out of the previous bucket
    const moved = items.map((x) =>
      x.id === "q-low" ? { ...x, dueDate: "2026-12-19" } : x
    );
    const regrouped = groupQuickTasksByDate(moved, todayKey);
    assert.equal(regrouped.get("2026-12-18").length, 3);
    assert.deepEqual(
      regrouped.get("2026-12-19").map((x) => x.id),
      ["q-low"]
    );
  });
});
