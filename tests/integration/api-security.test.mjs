import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { addDays } from "../../src/lib/date-utils.js";

const require = createRequire(path.resolve("package.json"));
const { neon } = require("@neondatabase/serverless");

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";
const sql = neon(process.env.DATABASE_URL);
const createdUserIds = new Set();

function randomTestIp(salt) {
  const oct3 = 1 + ((Math.floor(Math.random() * 200) + salt) % 250);
  const oct4 = 1 + ((Math.floor(Math.random() * 200) + salt * 7) % 250);
  return `198.51.${oct3}.${oct4}`;
}

function createCookieSession(ipHeader = randomTestIp(1)) {
  const cookies = new Map();

  function updateFromResponse(res) {
    const rawSetCookies =
      typeof res.headers.getSetCookie === "function"
        ? res.headers.getSetCookie()
        : [];
    for (const entry of rawSetCookies) {
      const [pair, ...attrs] = entry.split(";");
      const eqIdx = pair.indexOf("=");
      if (eqIdx === -1) continue;
      const name = pair.slice(0, eqIdx).trim();
      const val = pair.slice(eqIdx + 1).trim();
      const isExpired = attrs.some((a) => /max-age=0/i.test(a.trim()));
      if (!val || isExpired) cookies.delete(name);
      else cookies.set(name, val);
    }
  }

  async function request(pathname, options = {}) {
    const headers = {
      Origin: BASE_URL,
      "x-forwarded-for": ipHeader,
      ...(options.headers || {}),
    };
    const hdrCookie = Array.from(cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");
    if (hdrCookie) headers.Cookie = hdrCookie;
    if (options.json !== undefined) headers["Content-Type"] = "application/json";

    const res = await fetch(`${BASE_URL}${pathname}`, {
      method: options.method || "GET",
      headers,
      body:
        options.json !== undefined ? JSON.stringify(options.json) : options.body,
      redirect: options.redirect || "manual",
    });
    updateFromResponse(res);
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { status: res.status, headers: res.headers, text, json };
  }

  return { cookies, request };
}

describe("Phase 8 Live API Security, Multi-User Isolation & Neon Persistence", () => {
  after(async () => {
    for (const userId of createdUserIds) {
      await sql`DELETE FROM "user" WHERE id = ${userId}`;
    }
  });

  it("blocks unauthenticated requests across protected routes & APIs while serving /", async () => {
    const anon = createCookieSession(randomTestIp(2));
    for (const p of ["/dashboard", "/planner", "/subjects", "/quick-tasks", "/analytics", "/settings"]) {
      const res = await anon.request(p);
      assert.equal(res.status, 307, `Expected 307 redirect for ${p}`);
      assert.ok((res.headers.get("location") || "").startsWith("/login"));
    }

    for (const api of [
      "/api/bootstrap",
      "/api/tasks",
      "/api/subjects",
      "/api/events",
      "/api/quick-tasks",
      "/api/settings",
      "/api/rest-days",
      "/api/analytics/summary",
      "/api/analytics/activity",
    ]) {
      const res = await anon.request(api);
      assert.equal(res.status, 401, `Expected 401 for unauthenticated ${api}`);
    }

    const landing = await anon.request("/");
    assert.equal(landing.status, 200);
    assert.ok(landing.text.includes("Plan Smarter."));

    const notFoundRes = await anon.request("/nonexistent-route-qa-check");
    assert.equal(notFoundRes.status, 404, "Unknown route must return HTTP 404");
    assert.ok(notFoundRes.text.includes("Page not found"));
  });

  it("enforces registration rules, dual username/email login, rate limits, profile/password/delete lifecycle", async () => {
    const ts = Date.now().toString(36);
    const clientA = createCookieSession(randomTestIp(3));
    const userA = {
      name: "Alice QA",
      username: `aliceqa_${ts}`,
      email: `AliceQA_${ts}@Example.com`,
      password: `AlphaQA!${ts}99`,
    };

    const badEmail = await clientA.request("/api/auth/sign-up/email", {
      method: "POST",
      json: { name: "Bad", username: `bad_${ts}`, email: "bad-email", password: userA.password },
    });
    assert.equal(badEmail.status, 400);

    const commonPass = await clientA.request("/api/auth/sign-up/email", {
      method: "POST",
      json: { name: "Weak", username: `wk_${ts}`, email: `wk_${ts}@example.com`, password: "password123456" },
    });
    assert.equal(commonPass.status, 400);

    const reservedUser = await clientA.request("/api/auth/sign-up/email", {
      method: "POST",
      json: { name: "Admin", username: "admin", email: `adm_${ts}@example.com`, password: userA.password },
    });
    assert.equal(reservedUser.status, 400);

    const regA = await clientA.request("/api/auth/sign-up/email", {
      method: "POST",
      json: userA,
    });
    assert.equal(regA.status, 200, regA.text);
    const userAId = regA.json.user.id;
    createdUserIds.add(userAId);
    assert.equal(regA.json.user.email, userA.email.toLowerCase());
    assert.equal(regA.json.user.username, userA.username.toLowerCase());

    // Duplicate email and case-insensitive username rejection
    const dupClient = createCookieSession(randomTestIp(4));
    const dupUsername = await dupClient.request("/api/auth/sign-up/email", {
      method: "POST",
      json: {
        name: "Dup",
        username: userA.username.toUpperCase(),
        email: `other_${ts}@example.com`,
        password: userA.password,
      },
    });
    assert.ok(dupUsername.status >= 400);

    const dupEmail = await dupClient.request("/api/auth/sign-up/email", {
      method: "POST",
      json: {
        name: "Dup2",
        username: `uniq_${ts}`,
        email: userA.email.toLowerCase(),
        password: userA.password,
      },
    });
    assert.ok(dupEmail.status >= 400);

    // Login via username & email, plus brute-force rate limit (429) on dedicated IP
    const userLogin = createCookieSession(randomTestIp(5));
    const okUser = await userLogin.request("/api/auth/sign-in/username", {
      method: "POST",
      json: { username: userA.username.toUpperCase(), password: userA.password, rememberMe: true },
    });
    assert.equal(okUser.status, 200);

    const emailLogin = createCookieSession(randomTestIp(6));
    const okEmail = await emailLogin.request("/api/auth/sign-in/email", {
      method: "POST",
      json: { email: userA.email, password: userA.password, rememberMe: true },
    });
    assert.equal(okEmail.status, 200);

    const bruteClient = createCookieSession(randomTestIp(7));
    let hit429 = false;
    for (let i = 0; i < 10; i += 1) {
      const attempt = await bruteClient.request("/api/auth/sign-in/email", {
        method: "POST",
        json: { email: userA.email, password: "WrongPassword!999" },
      });
      if (attempt.status === 429) {
        hit429 = true;
        break;
      }
      assert.equal(attempt.status, 401);
    }
    assert.equal(hit429, true, "Rate limit 429 must trigger on repeated bad logins");

    // Password change invalidates old password and other sessions
    const newPass = `BetaNewQA!${ts}77`;
    const chg = await userLogin.request("/api/auth/change-password", {
      method: "POST",
      json: {
        currentPassword: userA.password,
        newPassword: newPass,
        revokeOtherSessions: true,
      },
    });
    assert.equal(chg.status, 200);

    const staleSession = await emailLogin.request("/api/bootstrap");
    assert.equal(staleSession.status, 401);

    const oldPassCheck = await createCookieSession(randomTestIp(8)).request(
      "/api/auth/sign-in/username",
      {
        method: "POST",
        json: { username: userA.username, password: userA.password },
      }
    );
    assert.ok(oldPassCheck.status >= 400);

    // Account deletion invalidates session and purges user row
    const del = await userLogin.request("/api/auth/delete-user", {
      method: "POST",
      json: { password: newPass },
    });
    assert.equal(del.status, 200);
    const postDel = await userLogin.request("/api/bootstrap");
    assert.equal(postDel.status, 401);

    const [remaining] = await sql`SELECT id FROM "user" WHERE id = ${userAId}`;
    assert.equal(remaining, undefined);
    createdUserIds.delete(userAId);
  });

  it("enforces two-user isolation, task completion locks, goal snapshots, and rest-day rules", async () => {
    const ts = `${Date.now().toString(36)}b`;
    const clientA = createCookieSession(randomTestIp(9));
    const clientB = createCookieSession(randomTestIp(10));

    const regA = await clientA.request("/api/auth/sign-up/email", {
      method: "POST",
      json: {
        name: "Isolation A",
        username: `isoa_${ts}`,
        email: `isoa_${ts}@example.com`,
        password: `IsoPassA!${ts}11`,
      },
    });
    assert.equal(regA.status, 200);
    const userAId = regA.json.user.id;
    createdUserIds.add(userAId);

    const regB = await clientB.request("/api/auth/sign-up/email", {
      method: "POST",
      json: {
        name: "Isolation B",
        username: `isob_${ts}`,
        email: `isob_${ts}@example.com`,
        password: `IsoPassB!${ts}22`,
      },
    });
    assert.equal(regB.status, 200);
    const userBId = regB.json.user.id;
    createdUserIds.add(userBId);

    const bootA = await clientA.request("/api/bootstrap");
    const todayKey = bootA.json.todayKey;
    const yesterdayKey = addDays(todayKey, -1);
    const tomorrowKey = addDays(todayKey, 1);

    // Create subjects & tasks for both users
    const subA = await clientA.request("/api/subjects", {
      method: "POST",
      json: { name: "Physics", color: "#4F7DF3", userId: userBId },
    });
    assert.equal(subA.status, 201);
    const subAId = subA.json.subject.id;

    const editSubA = await clientA.request(`/api/subjects/${subAId}`, {
      method: "PATCH",
      json: { name: "Applied Physics", color: "#6366F1" },
    });
    assert.equal(editSubA.status, 200);
    assert.equal(editSubA.json.subject.name, "Applied Physics");

    // Verify concurrent parallel requests succeed reliably on Neon adapter
    const [pBoot, pSub, pTasks] = await Promise.all([
      clientA.request("/api/bootstrap"),
      clientA.request("/api/subjects"),
      clientA.request("/api/tasks"),
    ]);
    assert.equal(pBoot.status, 200);
    assert.equal(pSub.status, 200);
    assert.equal(pTasks.status, 200);

    const subB = await clientB.request("/api/subjects", {
      method: "POST",
      json: { name: "Chemistry", color: "#34B67A" },
    });
    assert.equal(subB.status, 201);
    const subBId = subB.json.subject.id;

    // Cross-user subject reference rejected
    const crossSubTask = await clientA.request("/api/tasks", {
      method: "POST",
      json: {
        title: "Cross subject attempt",
        subjectId: subBId,
        scheduledDate: todayKey,
        estimatedMinutes: 30,
        priority: "HIGH",
      },
    });
    assert.equal(crossSubTask.status, 400);

    // Create today, future, and past tasks for A (and unassigned task)
    const todayTask = await clientA.request("/api/tasks", {
      method: "POST",
      json: {
        title: "Today Core Task",
        subjectId: subAId,
        scheduledDate: todayKey,
        estimatedMinutes: 45,
        priority: "HIGH",
        userId: userBId, // forged userId ignored
      },
    });
    assert.equal(todayTask.status, 201);
    const todayTaskId = todayTask.json.task.id;

    const futureTask = await clientA.request("/api/tasks", {
      method: "POST",
      json: {
        title: "Future Unassigned",
        subjectId: null,
        scheduledDate: tomorrowKey,
        estimatedMinutes: 30,
        priority: "LOW",
      },
    });
    assert.equal(futureTask.status, 201);
    const futureTaskId = futureTask.json.task.id;

    const pastTask = await clientA.request("/api/tasks", {
      method: "POST",
      json: {
        title: "Past Locked",
        subjectId: null,
        scheduledDate: yesterdayKey,
        estimatedMinutes: 25,
        priority: "MEDIUM",
      },
    });
    assert.equal(pastTask.status, 201);
    const pastTaskId = pastTask.json.task.id;

    // Cross-user IDOR checks (A <-> B)
    assert.equal((await clientB.request(`/api/tasks/${todayTaskId}`)).status, 404);
    assert.equal(
      (await clientB.request(`/api/tasks/${todayTaskId}`, { method: "PATCH", json: { title: "Hack" } })).status,
      404
    );
    assert.equal((await clientB.request(`/api/tasks/${todayTaskId}`, { method: "DELETE" })).status, 404);
    assert.equal((await clientB.request(`/api/subjects/${subAId}`)).status, 404);
    assert.equal((await clientB.request(`/api/subjects/${subAId}`, { method: "DELETE" })).status, 404);
    assert.equal(
      (
        await clientA.request(`/api/subjects/${subAId}`, {
          method: "DELETE",
          json: { reassignToSubjectId: subBId },
        })
      ).status,
      404
    );

    // Completion restrictions
    assert.equal(
      (await clientA.request(`/api/tasks/${futureTaskId}`, { method: "PATCH", json: { status: "COMPLETED" } })).status,
      400
    );
    assert.equal(
      (await clientA.request(`/api/tasks/${pastTaskId}`, { method: "PATCH", json: { status: "COMPLETED" } })).status,
      400
    );
    assert.equal(
      (await clientA.request(`/api/tasks/${pastTaskId}`, { method: "PATCH", json: { title: "Edit past" } })).status,
      400
    );

    // Complete today's task (server sets completedAt; forged completedAt ignored)
    const forgedTime = "2020-01-01T12:00:00.000Z";
    const completeToday = await clientA.request(`/api/tasks/${todayTaskId}`, {
      method: "PATCH",
      json: { status: "COMPLETED", completedAt: forgedTime },
    });
    assert.equal(completeToday.status, 200);
    assert.notEqual(completeToday.json.task.completedAt, forgedTime);

    // Completed task cannot be rescheduled directly to tomorrow without reopening first
    const moveCompleted = await clientA.request(`/api/tasks/${todayTaskId}`, {
      method: "PATCH",
      json: { scheduledDate: tomorrowKey },
    });
    assert.equal(moveCompleted.status, 400);

    // Change dailyTarget -> 1 -> streak becomes 1; historical activity target snapshot preserved
    await clientA.request("/api/settings", { method: "PATCH", json: { dailyTarget: 1 } });
    const sumA = await clientA.request("/api/analytics/summary?range=30d");
    assert.equal(sumA.status, 200);
    assert.equal(sumA.json.streakMetrics.currentStreak, 1);

    // Ensure User B stays completely unaffected and empty
    const sumB = await clientB.request("/api/analytics/summary?range=30d");
    assert.equal(sumB.status, 200);
    assert.equal(sumB.json.streakMetrics.currentStreak, 0);
    assert.equal(sumB.json.analytics.totalCompletedTasks, 0);

    // Rest-day prospective, overlap (409), retroactive (400), edit, cancel + isolation
    assert.equal(
      (
        await clientA.request("/api/rest-days", {
          method: "POST",
          json: { startDate: yesterdayKey, endDate: yesterdayKey },
        })
      ).status,
      400
    );
    const rest1 = await clientA.request("/api/rest-days", {
      method: "POST",
      json: { startDate: addDays(todayKey, 3), endDate: addDays(todayKey, 5), reason: "Break" },
    });
    assert.equal(rest1.status, 201);
    const rest1Id = rest1.json.restDay.id;

    assert.equal(
      (
        await clientA.request("/api/rest-days", {
          method: "POST",
          json: { startDate: addDays(todayKey, 4), endDate: addDays(todayKey, 6) },
        })
      ).status,
      409
    );
    assert.equal((await clientB.request(`/api/rest-days/${rest1Id}`)).status, 404);
    assert.equal((await clientA.request(`/api/rest-days/${rest1Id}`, { method: "DELETE" })).status, 200);

    // Delete completed task -> updates DailyActivity count back to 0 and drops currentStreak to 0
    const delDone = await clientA.request(`/api/tasks/${todayTaskId}`, { method: "DELETE" });
    assert.equal(delDone.status, 200);
    const sumAfterDel = await clientA.request("/api/analytics/summary?range=30d");
    assert.equal(sumAfterDel.json.streakMetrics.completedToday, 0);
    assert.equal(sumAfterDel.json.streakMetrics.currentStreak, 0);

    // Past task deletion is allowed; subject delete with unassign preserves nothing broken
    assert.equal((await clientA.request(`/api/tasks/${pastTaskId}`, { method: "DELETE" })).status, 200);

    // --- Calendar Events CRUD, multi-day, completion status, isolation & streak neutrality ---
    assert.equal(
      (
        await clientA.request("/api/events", {
          method: "POST",
          json: {
            title: "Cross user event",
            category: "EXAM",
            startDate: todayKey,
            subjectId: subBId,
          },
        })
      ).status,
      400
    );

    assert.equal(
      (
        await clientA.request("/api/events", {
          method: "POST",
          json: {
            title: "Bad same day time",
            category: "MEETING",
            startDate: todayKey,
            endDate: todayKey,
            isAllDay: false,
            startTime: "15:00",
            endTime: "10:00",
          },
        })
      ).status,
      400
    );

    const evExam = await clientA.request("/api/events", {
      method: "POST",
      json: {
        title: "Math Exam",
        category: "EXAM",
        startDate: todayKey,
        isAllDay: false,
        startTime: "10:00",
        endTime: "13:00",
        subjectId: subAId,
        description: "Hall B",
        userId: userBId,
      },
    });
    assert.equal(evExam.status, 201);
    const evExamId = evExam.json.event.id;
    assert.equal(evExam.json.event.status, null);

    const evAssign = await clientA.request("/api/events", {
      method: "POST",
      json: {
        title: "Overdue Java Assignment",
        category: "ASSIGNMENT_DEADLINE",
        startDate: yesterdayKey,
        endDate: yesterdayKey,
        isAllDay: true,
        subjectId: subAId,
      },
    });
    assert.equal(evAssign.status, 201);
    const evAssignId = evAssign.json.event.id;
    assert.equal(evAssign.json.event.status, "PENDING");

    const evMulti = await clientA.request("/api/events", {
      method: "POST",
      json: {
        title: "New Year Tech Fest",
        category: "COLLEGE_EVENT",
        startDate: "2026-12-30",
        endDate: "2027-01-02",
        isAllDay: false,
        startTime: "22:00",
        endTime: "02:00",
      },
    });
    assert.equal(evMulti.status, 201);
    const evMultiId = evMulti.json.event.id;
    assert.equal(evMulti.json.event.isMultiDay, true);

    // Date-range & status=OVERDUE & search filtering
    const rangeHit = await clientA.request("/api/events?from=2027-01-01&to=2027-01-05");
    assert.equal(rangeHit.status, 200);
    assert.ok(rangeHit.json.events.some((e) => e.id === evMultiId));

    const overdueHit = await clientA.request("/api/events?status=OVERDUE&search=Java");
    assert.equal(overdueHit.status, 200);
    assert.equal(overdueHit.json.events.length, 1);
    assert.equal(overdueHit.json.events[0].id, evAssignId);

    // Complete assignment event & verify editing unrelated field preserves COMPLETED status
    const markEvDone = await clientA.request(`/api/events/${evAssignId}`, {
      method: "PATCH",
      json: { status: "COMPLETED" },
    });
    assert.equal(markEvDone.status, 200);
    assert.equal(markEvDone.json.event.status, "COMPLETED");
    assert.ok(markEvDone.json.event.completedAt);

    const editEvPreserves = await clientA.request(`/api/events/${evAssignId}`, {
      method: "PATCH",
      json: { title: "Java Assignment Final", description: "Submitted portal" },
    });
    assert.equal(editEvPreserves.status, 200);
    assert.equal(editEvPreserves.json.event.status, "COMPLETED");

    // Verify completing/managing events did NOT affect study tasks or streaks
    const sumVerifyNoStreak = await clientA.request("/api/analytics/summary?range=30d");
    assert.equal(sumVerifyNoStreak.json.streakMetrics.completedToday, 0);
    assert.equal(sumVerifyNoStreak.json.streakMetrics.currentStreak, 0);

    // Two-user isolation for events
    assert.equal((await clientB.request(`/api/events/${evExamId}`)).status, 404);
    assert.equal(
      (await clientB.request(`/api/events/${evExamId}`, { method: "PATCH", json: { title: "Hijack" } })).status,
      404
    );
    assert.equal((await clientB.request(`/api/events/${evExamId}`, { method: "DELETE" })).status, 404);

    // Deleting subject with unassign preserves events cleanly (subjectId -> null)
    assert.equal(
      (await clientA.request(`/api/subjects/${subAId}?mode=unassign`, { method: "DELETE" })).status,
      200
    );
    const examAfterSubDel = await clientA.request(`/api/events/${evExamId}`);
    assert.equal(examAfterSubDel.status, 200);
    assert.equal(examAfterSubDel.json.event.subjectId, null);

    // Clean up events
    assert.equal((await clientA.request(`/api/events/${evExamId}`, { method: "DELETE" })).status, 200);
    assert.equal((await clientA.request(`/api/events/${evAssignId}`, { method: "DELETE" })).status, 200);
    assert.equal((await clientA.request(`/api/events/${evMultiId}`, { method: "DELETE" })).status, 200);

    // --- Quick Tasks 2.0 CRUD, required dueDate, editing, completion, two-user & streak isolation ---
    // Creation without date, with empty date, or with invalid date must return 400
    assert.equal(
      (
        await clientA.request("/api/quick-tasks", {
          method: "POST",
          json: { title: "Missing date" },
        })
      ).status,
      400
    );
    assert.equal(
      (
        await clientA.request("/api/quick-tasks", {
          method: "POST",
          json: { title: "Empty date", dueDate: "" },
        })
      ).status,
      400
    );
    assert.equal(
      (
        await clientA.request("/api/quick-tasks", {
          method: "POST",
          json: { title: "Invalid date", dueDate: "2025-02-29" },
        })
      ).status,
      400
    );
    assert.equal(
      (
        await clientA.request("/api/quick-tasks", {
          method: "POST",
          json: { title: "   ", dueDate: todayKey },
        })
      ).status,
      400
    );
    assert.equal(
      (
        await clientA.request("/api/quick-tasks", {
          method: "POST",
          json: { title: "Bad cat", dueDate: todayKey, category: "ACADEMIC", priority: "CRITICAL" },
        })
      ).status,
      400
    );

    const qtDated = await clientA.request("/api/quick-tasks", {
      method: "POST",
      json: { title: "Call college office", dueDate: todayKey, userId: userBId },
    });
    assert.equal(qtDated.status, 201);
    const qt1Id = qtDated.json.quickTask.id;
    assert.equal(qtDated.json.quickTask.dueDate, todayKey);
    assert.equal(qtDated.json.quickTask.priority, "MEDIUM");
    assert.equal(qtDated.json.quickTask.category, "PERSONAL");
    assert.equal(qtDated.json.quickTask.status, "PENDING");

    const qtOverdue = await clientA.request("/api/quick-tasks", {
      method: "POST",
      json: {
        title: "Pay electricity bill",
        description: "Online portal",
        dueDate: yesterdayKey,
        priority: "HIGH",
        category: "FINANCE",
      },
    });
    assert.equal(qtOverdue.status, 201);
    const qt2Id = qtOverdue.json.quickTask.id;

    // Attempting to clear dueDate via PATCH must be rejected (400)
    assert.equal(
      (
        await clientA.request(`/api/quick-tasks/${qt1Id}`, {
          method: "PATCH",
          json: { dueDate: null },
        })
      ).status,
      400
    );

    // Edit priority, category, title, and dueDate
    const qtUpdated = await clientA.request(`/api/quick-tasks/${qt1Id}`, {
      method: "PATCH",
      json: {
        title: "Call registrar office",
        dueDate: addDays(todayKey, 2),
        priority: "HIGH",
        category: "CALLS",
      },
    });
    assert.equal(qtUpdated.status, 200);
    assert.equal(qtUpdated.json.quickTask.dueDate, addDays(todayKey, 2));
    assert.equal(qtUpdated.json.quickTask.priority, "HIGH");
    assert.equal(qtUpdated.json.quickTask.category, "CALLS");

    // Date-range & OVERDUE / UPCOMING queries
    const qtOverdueList = await clientA.request("/api/quick-tasks?status=OVERDUE");
    assert.equal(qtOverdueList.status, 200);
    assert.ok(qtOverdueList.json.quickTasks.some((q) => q.id === qt2Id));
    assert.equal(qtOverdueList.json.quickTasks.some((q) => q.id === qt1Id), false);

    const qtUpcomingRange = await clientA.request(
      `/api/quick-tasks?status=UPCOMING&from=${addDays(todayKey, 1)}&to=${addDays(todayKey, 3)}`
    );
    assert.equal(qtUpcomingRange.status, 200);
    assert.ok(qtUpcomingRange.json.quickTasks.some((q) => q.id === qt1Id));

    // Complete overdue quick task -> completedAt set, disappears from OVERDUE, never touches academic streak!
    const qtDone = await clientA.request(`/api/quick-tasks/${qt2Id}`, {
      method: "PATCH",
      json: { status: "COMPLETED" },
    });
    assert.equal(qtDone.status, 200);
    assert.equal(qtDone.json.quickTask.status, "COMPLETED");
    assert.ok(qtDone.json.quickTask.completedAt);

    // Changing dueDate on a completed task retains completedAt & status
    const qtMoveCompleted = await clientA.request(`/api/quick-tasks/${qt2Id}`, {
      method: "PATCH",
      json: { dueDate: todayKey },
    });
    assert.equal(qtMoveCompleted.status, 200);
    assert.equal(qtMoveCompleted.json.quickTask.status, "COMPLETED");
    assert.equal(qtMoveCompleted.json.quickTask.completedAt, qtDone.json.quickTask.completedAt);

    const qtOverdueAfterDone = await clientA.request("/api/quick-tasks?status=OVERDUE");
    assert.equal(qtOverdueAfterDone.json.quickTasks.some((q) => q.id === qt2Id), false);

    // Verify streak, completedToday, study tasks & analytics remain completely untouched
    const sumAfterQt = await clientA.request("/api/analytics/summary?range=30d");
    assert.equal(sumAfterQt.json.streakMetrics.completedToday, 0);
    assert.equal(sumAfterQt.json.streakMetrics.currentStreak, 0);
    assert.equal(sumAfterQt.json.streakMetrics.longestStreak, 0);
    assert.equal(sumAfterQt.json.streakMetrics.totalProductiveDays, 0);
    assert.equal(sumAfterQt.json.analytics.totalCompletedTasks, 0);

    // Reopen completed quick task -> clears completedAt and restores overdue if dueDate < today
    const qtReopen = await clientA.request(`/api/quick-tasks/${qt2Id}`, {
      method: "PATCH",
      json: { status: "PENDING", dueDate: yesterdayKey },
    });
    assert.equal(qtReopen.status, 200);
    assert.equal(qtReopen.json.quickTask.completedAt, null);
    assert.equal(qtReopen.json.quickTask.dueDate, yesterdayKey);

    // Two-user isolation for Quick Tasks
    assert.equal((await clientB.request(`/api/quick-tasks/${qt1Id}`)).status, 404);
    assert.equal(
      (await clientB.request(`/api/quick-tasks/${qt1Id}`, { method: "PATCH", json: { title: "Hijack" } })).status,
      404
    );
    assert.equal((await clientB.request(`/api/quick-tasks/${qt1Id}`, { method: "DELETE" })).status, 404);
    const listBQt = await clientB.request("/api/quick-tasks");
    assert.equal(listBQt.json.quickTasks.length, 0);

    // Delete both pending and completed quick tasks cleanly
    assert.equal((await clientA.request(`/api/quick-tasks/${qt1Id}`, { method: "DELETE" })).status, 200);
    await clientA.request(`/api/quick-tasks/${qt2Id}`, { method: "PATCH", json: { status: "COMPLETED" } });
    assert.equal((await clientA.request(`/api/quick-tasks/${qt2Id}`, { method: "DELETE" })).status, 200);
  });
});
