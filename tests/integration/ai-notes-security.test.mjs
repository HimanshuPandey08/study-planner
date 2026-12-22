import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import path from "node:path";
import {
  buildSimpleDocxBuffer,
  buildSimplePdfBuffer,
} from "../helpers/doc-fixtures.mjs";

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

function createCookieSession(ipHeader = randomTestIp(11)) {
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
    if (cookies.size > 0) {
      headers.Cookie = Array.from(cookies.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join("; ");
    }
    if (options.json !== undefined) headers["Content-Type"] = "application/json";

    const res = await fetch(`${BASE_URL}${pathname}`, {
      method: options.method || "GET",
      headers,
      body:
        options.json !== undefined ? JSON.stringify(options.json) : options.body,
      redirect: options.redirect || "manual",
    });
    updateFromResponse(res);
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json") || contentType.includes("text/")) {
      const text = await res.text();
      let json = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = null;
      }
      return { status: res.status, headers: res.headers, text, json };
    }
    const buf = Buffer.from(await res.arrayBuffer());
    return { status: res.status, headers: res.headers, buffer: buf, text: "", json: null };
  }

  return { request };
}

async function signUpTestUser(tag, ipSalt) {
  const client = createCookieSession(randomTestIp(ipSalt));
  const suffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const username = `ain_${tag}_${suffix}`;
  const email = `${username}@example.com`;
  const res = await client.request("/api/auth/sign-up/email", {
    method: "POST",
    json: {
      name: `Notes ${tag}`,
      username,
      email,
      password: "NotesStrongPass!2026",
    },
  });
  assert.equal(res.status, 200, `Signup failed: ${res.text}`);
  const userId = res.json.user.id;
  createdUserIds.add(userId);
  return { client, userId };
}

describe("AI Notes Studio Integration, Storage, Resources, and Two-User Security", () => {
  after(async () => {
    for (const userId of createdUserIds) {
      await sql`DELETE FROM "user" WHERE id = ${userId}`;
    }
  });

  it("blocks unauthenticated requests to /notes and all Notes API routes", async () => {
    const anon = createCookieSession(randomTestIp(20));

    for (const route of ["/notes", "/notes/doc_123", "/notes/resources/gen_123"]) {
      const res = await anon.request(route);
      assert.equal(res.status, 307);
      assert.ok((res.headers.get("location") || "").startsWith("/login"));
    }

    for (const [method, endpoint] of [
      ["GET", "/api/notes"],
      ["POST", "/api/notes"],
      ["GET", "/api/notes/doc_123"],
      ["PATCH", "/api/notes/doc_123"],
      ["DELETE", "/api/notes/doc_123"],
      ["POST", "/api/notes/doc_123/process"],
      ["GET", "/api/notes/doc_123/status"],
      ["GET", "/api/notes/doc_123/file"],
      ["POST", "/api/notes/doc_123/generate/summary"],
      ["GET", "/api/note-generations"],
      ["GET", "/api/note-generations/gen_123"],
      ["PATCH", "/api/note-generations/gen_123"],
      ["DELETE", "/api/note-generations/gen_123"],
      ["PATCH", "/api/flashcards/fc_123"],
      ["GET", "/api/note-generations/gen_123/attempts"],
      ["POST", "/api/note-generations/gen_123/attempts"],
    ]) {
      const res = await anon.request(endpoint, { method });
      assert.equal(res.status, 401, `Expected 401 for ${method} ${endpoint}`);
    }
  });

  it("validates uploads, extracts PDF/DOCX/TXT, handles scanned PDFs, enforces 2-user isolation, and persists edits/flashcards/attempts", async () => {
    const { client: userA, userId: userAId } = await signUpTestUser("a", 31);
    const { client: userB } = await signUpTestUser("b", 42);

    // Create subjects for A and B
    const subA = await userA.request("/api/subjects", {
      method: "POST",
      json: { name: "Algorithms", color: "#4F7DF3" },
    });
    assert.equal(subA.status, 201);
    const subAId = subA.json.subject.id;

    const subB = await userB.request("/api/subjects", {
      method: "POST",
      json: { name: "User B Subject", color: "#34B67A" },
    });
    assert.equal(subB.status, 201);
    const subBId = subB.json.subject.id;

    // 1. Reject unsupported format, empty file, spoofed PDF, and cross-user subject
    const badExtForm = new FormData();
    badExtForm.append("file", new File(["hello"], "virus.exe", { type: "application/octet-stream" }));
    assert.equal((await userA.request("/api/notes", { method: "POST", body: badExtForm })).status, 400);

    const emptyForm = new FormData();
    emptyForm.append("file", new File([""], "empty.txt", { type: "text/plain" }));
    assert.equal((await userA.request("/api/notes", { method: "POST", body: emptyForm })).status, 400);

    const spoofPdfForm = new FormData();
    spoofPdfForm.append("file", new File(["Not a real PDF"], "fake.pdf", { type: "application/pdf" }));
    assert.equal((await userA.request("/api/notes", { method: "POST", body: spoofPdfForm })).status, 400);

    const crossSubForm = new FormData();
    crossSubForm.append("file", new File(["Valid text content for subject test."], "notes.txt", { type: "text/plain" }));
    crossSubForm.append("subjectId", subBId);
    assert.equal((await userA.request("/api/notes", { method: "POST", body: crossSubForm })).status, 400);

    // 2. Upload valid TXT, DOCX, and 2-page PDF
    const txtForm = new FormData();
    txtForm.append(
      "file",
      new File(
        ["Binary search runs in O(log n) time on sorted arrays. Merge sort uses divide and conquer."],
        "sorting.txt",
        { type: "text/plain" }
      )
    );
    txtForm.append("subjectId", subAId);
    const txtRes = await userA.request("/api/notes", { method: "POST", body: txtForm });
    assert.equal(txtRes.status, 201);
    const txtDocId = txtRes.json.document.id;
    assert.equal(txtRes.json.document.processingStatus, "READY");
    assert.equal(txtRes.json.document.subjectId, subAId);
    assert.ok(txtRes.json.document.chunkCount >= 1);

    const docxBuf = buildSimpleDocxBuffer([
      "Graph breadth-first search uses a queue and visits vertices by level.",
      "Topological sort applies to directed acyclic graphs.",
    ]);
    const docxForm = new FormData();
    docxForm.append(
      "file",
      new File([docxBuf], "graphs.docx", {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      })
    );
    const docxRes = await userA.request("/api/notes", { method: "POST", body: docxForm });
    assert.equal(docxRes.status, 201);
    const docxDocId = docxRes.json.document.id;
    assert.equal(docxRes.json.document.processingStatus, "READY");

    const pdfBuf = buildSimplePdfBuffer([
      "Page 1 covers Dijkstra shortest paths using a min-priority queue.",
      "Page 2 covers Bellman-Ford handling negative edge weights cleanly.",
    ]);
    const pdfForm = new FormData();
    pdfForm.append("file", new File([pdfBuf], "shortest_paths.pdf", { type: "application/pdf" }));
    const pdfRes = await userA.request("/api/notes", { method: "POST", body: pdfForm });
    assert.equal(pdfRes.status, 201);
    const pdfDocId = pdfRes.json.document.id;
    assert.equal(pdfRes.json.document.processingStatus, "READY");
    assert.equal(pdfRes.json.document.pageCount, 2);

    // 3. Scanned PDF upload marks FAILED with isScannedPdf: true
    const scannedPdfBuf = buildSimplePdfBuffer(["", ""]);
    const scannedForm = new FormData();
    scannedForm.append("file", new File([scannedPdfBuf], "scanned.pdf", { type: "application/pdf" }));
    const scannedRes = await userA.request("/api/notes", { method: "POST", body: scannedForm });
    assert.equal(scannedRes.status, 201);
    const scannedDocId = scannedRes.json.document.id;
    assert.equal(scannedRes.json.document.processingStatus, "FAILED");
    assert.equal(scannedRes.json.document.isScannedPdf, true);

    // 4. Verify private download via short-lived access link and headers
    const detailA = await userA.request(`/api/notes/${pdfDocId}`);
    assert.equal(detailA.status, 200);
    assert.ok(detailA.json.fileAccess?.url);
    assert.ok(!detailA.text.includes(process.env.GEMINI_API_KEY || "NO_KEY_SET_TEST_CHECK"));

    const fileDl = await userA.request(detailA.json.fileAccess.url);
    assert.equal(fileDl.status, 200);
    assert.equal(fileDl.headers.get("x-content-options") || fileDl.headers.get("x-content-type-options"), "nosniff");
    assert.ok((fileDl.headers.get("cache-control") || "").includes("no-store"));

    // Tampered token rejected
    assert.equal(
      (await userA.request(`/api/notes/${pdfDocId}/file?token=invalid_token`)).status,
      403
    );

    // 5. Rename, reassign subject, and verify subject deletion unassigns notes cleanly
    const renamed = await userA.request(`/api/notes/${txtDocId}`, {
      method: "PATCH",
      json: { title: "Sorting & Searching Master Notes" },
    });
    assert.equal(renamed.status, 200);
    assert.equal(renamed.json.document.title, "Sorting & Searching Master Notes");

    assert.equal(
      (await userA.request(`/api/subjects/${subAId}?mode=unassign`, { method: "DELETE" })).status,
      200
    );
    const afterSubDel = await userA.request(`/api/notes/${txtDocId}`);
    assert.equal(afterSubDel.status, 200);
    assert.equal(afterSubDel.json.document.subjectId, null);

    // 6. Verify missing GEMINI_API_KEY fails safely with 503 if not set in local .env
    if (!process.env.GEMINI_API_KEY) {
      const genNoKey = await userA.request(`/api/notes/${pdfDocId}/generate/summary`, {
        method: "POST",
        json: { length: "SHORT" },
      });
      assert.equal(genNoKey.status, 503);
      assert.match(genNoKey.json.error, /GEMINI_API_KEY/i);
    }

    // 7. Create saved NoteGeneration resources (Summary, Flashcards, MCQ) directly in Neon for full API & isolation testing
    const sumGenId = `gen_sum_${randomUUID().slice(0, 8)}`;
    const fcGenId = `gen_fc_${randomUUID().slice(0, 8)}`;
    const qGenId = `gen_q_${randomUUID().slice(0, 8)}`;
    const fcCardId = `fc_${randomUUID().slice(0, 8)}`;

    const originalSummaryContent = {
      title: "Original AI Summary",
      overview: "Dijkstra and Bellman-Ford overview.",
      sections: [{ heading: "Dijkstra", bullets: ["Non-negative weights"], pageRefs: [1] }],
      keyTakeaways: ["Use min-heap for efficiency"],
    };

    await sql`
      INSERT INTO "NoteGeneration" (
        id, "userId", "documentId", type, title, status, "generatedContent", model, "updatedAt"
      ) VALUES (
        ${sumGenId}, ${userAId}, ${pdfDocId}, 'SUMMARY', 'Original AI Summary', 'READY',
        ${JSON.stringify(originalSummaryContent)}::jsonb, 'gemini-3.8-flash', NOW()
      )
    `;

    await sql`
      INSERT INTO "NoteGeneration" (
        id, "userId", "documentId", type, title, status, "generatedContent", model, "updatedAt"
      ) VALUES (
        ${fcGenId}, ${userAId}, ${pdfDocId}, 'FLASHCARDS', 'Graph Cards', 'READY',
        ${JSON.stringify({ title: "Graph Cards", cards: [{ front: "Bellman-Ford handles?", back: "Negative weights", difficulty: "MEDIUM", sourcePage: 2 }] })}::jsonb,
        'gemini-3.8-flash', NOW()
      )
    `;

    await sql`
      INSERT INTO "Flashcard" (
        id, "generationId", "cardIndex", front, back, difficulty, "sourcePage", "reviewStatus", "updatedAt"
      ) VALUES (
        ${fcCardId}, ${fcGenId}, 0, 'Bellman-Ford handles?', 'Negative weights', 'MEDIUM', 2, 'UNREVIEWED', NOW()
      )
    `;

    const mcqContent = {
      title: "Shortest Path Quiz",
      questionType: "MCQ",
      questions: [
        {
          id: "q-1",
          type: "MCQ",
          question: "Which algorithm supports negative edge weights?",
          options: ["Dijkstra", "Bellman-Ford", "Prim", "Kruskal"],
          correctOptionIndex: 1,
          explanation: "Bellman-Ford relaxes all edges V-1 times.",
          difficulty: "EASY",
          sourcePage: 2,
        },
        {
          id: "q-2",
          type: "MCQ",
          question: "What queue does Dijkstra typically use?",
          options: ["FIFO queue", "Min-priority queue", "LIFO stack", "Deque"],
          correctOptionIndex: 1,
          explanation: "Extracts the minimum tentative distance vertex.",
          difficulty: "MEDIUM",
          sourcePage: 1,
        },
      ],
    };

    await sql`
      INSERT INTO "NoteGeneration" (
        id, "userId", "documentId", type, title, status, "generatedContent", model, "updatedAt"
      ) VALUES (
        ${qGenId}, ${userAId}, ${pdfDocId}, 'QUESTIONS', 'Shortest Path Quiz', 'READY',
        ${JSON.stringify(mcqContent)}::jsonb, 'gemini-3.8-flash', NOW()
      )
    `;

    // Edit summary -> editedContent saved separately, original generatedContent preserved
    const editSum = await userA.request(`/api/note-generations/${sumGenId}`, {
      method: "PATCH",
      json: {
        title: "My Custom Summary",
        editedContent: { ...originalSummaryContent, overview: "User edited overview." },
      },
    });
    assert.equal(editSum.status, 200);
    assert.equal(editSum.json.generation.editedContent.overview, "User edited overview.");
    assert.equal(editSum.json.generation.generatedContent.overview, "Dijkstra and Bellman-Ford overview.");

    // Flashcard review progress persists
    const fcPatch = await userA.request(`/api/flashcards/${fcCardId}`, {
      method: "PATCH",
      json: { reviewStatus: "KNOWN" },
    });
    assert.equal(fcPatch.status, 200);
    assert.equal(fcPatch.json.flashcard.reviewStatus, "KNOWN");

    // Practice attempt server-scoring & persistence
    const attemptRes = await userA.request(`/api/note-generations/${qGenId}/attempts`, {
      method: "POST",
      json: { answers: { "q-1": 1, "q-2": 0 } },
    });
    assert.equal(attemptRes.status, 201);
    assert.equal(attemptRes.json.attempt.score, 1);
    assert.equal(attemptRes.json.attempt.totalQuestions, 2);
    assert.equal(attemptRes.json.attempt.accuracy, 50);

    // 8. Two-user cross-account access isolation across documents, files, resources, flashcards, and attempts
    assert.equal((await userB.request(`/api/notes/${pdfDocId}`)).status, 404);
    assert.equal(
      (await userB.request(`/api/notes/${pdfDocId}`, { method: "PATCH", json: { title: "Hijack" } })).status,
      404
    );
    assert.equal((await userB.request(`/api/notes/${pdfDocId}`, { method: "DELETE" })).status, 404);
    assert.equal((await userB.request(`/api/notes/${pdfDocId}/status`)).status, 404);
    assert.equal((await userB.request(`/api/notes/${pdfDocId}/file`)).status, 404);
    assert.equal((await userB.request(detailA.json.fileAccess.url)).status, 403);
    assert.equal((await userB.request(`/api/notes/${pdfDocId}/process`, { method: "POST" })).status, 404);
    assert.equal(
      (await userB.request(`/api/notes/${pdfDocId}/generate/summary`, { method: "POST", json: {} })).status,
      404
    );
    assert.equal((await userB.request(`/api/note-generations/${sumGenId}`)).status, 404);
    assert.equal(
      (await userB.request(`/api/note-generations/${sumGenId}`, { method: "PATCH", json: { title: "Hijack" } })).status,
      404
    );
    assert.equal((await userB.request(`/api/note-generations/${sumGenId}`, { method: "DELETE" })).status, 404);
    assert.equal(
      (await userB.request(`/api/flashcards/${fcCardId}`, { method: "PATCH", json: { reviewStatus: "KNOWN" } })).status,
      404
    );
    assert.equal((await userB.request(`/api/note-generations/${qGenId}/attempts`)).status, 404);
    assert.equal(
      (await userB.request(`/api/note-generations/${qGenId}/attempts`, { method: "POST", json: { answers: {} } })).status,
      404
    );

    // 9. Strict feature isolation: AI Notes Studio never alters Study Planner streaks or completed task analytics
    const analyticsSum = await userA.request("/api/analytics/summary?range=30d");
    assert.equal(analyticsSum.status, 200);
    assert.equal(analyticsSum.json.streakMetrics.completedToday, 0);
    assert.equal(analyticsSum.json.streakMetrics.currentStreak, 0);
    assert.equal(analyticsSum.json.streakMetrics.totalProductiveDays, 0);
    assert.equal(analyticsSum.json.analytics.totalCompletedTasks, 0);

    // 10. Clean up uploaded documents via DELETE /api/notes/[id] so private files on disk are also deleted
    for (const id of [txtDocId, docxDocId, pdfDocId, scannedDocId]) {
      assert.equal((await userA.request(`/api/notes/${id}`, { method: "DELETE" })).status, 200);
    }
  });
});
