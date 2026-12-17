import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { hasPassedPushGate, isCurrentMain, migrationStatus } from "../scripts/ci/release-policy.ts";
import { checkMigrations } from "../scripts/ci/release.ts";

const candidate = "a".repeat(40);
const previous = "b".repeat(40);
const successfulPush = {
  head_sha: candidate,
  head_branch: "main",
  event: "push",
  status: "completed",
  conclusion: "success",
};

test("a successful push only qualifies while its SHA is the main tip", () => {
  assert.equal(hasPassedPushGate({ workflow_runs: [successfulPush] }, candidate), true);
  assert.equal(isCurrentMain({ object: { sha: candidate } }, candidate), true);
  assert.equal(isCurrentMain({ object: { sha: previous } }, candidate), false);
});

test("an old success cannot override an unfinished or failed run", () => {
  for (const latest of [
    { status: "in_progress", conclusion: null },
    { conclusion: "failure" },
    { conclusion: "cancelled" },
    { event: "schedule" },
    { head_branch: "feature" },
    { head_sha: previous },
  ]) {
    assert.equal(hasPassedPushGate({
      workflow_runs: [{ ...successfulPush, ...latest }, successfulPush],
    }, candidate), false);
  }
  assert.equal(hasPassedPushGate({ workflow_runs: [] }, candidate), false);
});

const first = "20261024000100";
const second = "20261024000200";
const files = [`${second}_authorize.sql`, `${first}_create.sql`, "README.md"];

test("only an exact production migration history permits release", () => {
  assert.equal(migrationStatus(files, [{ version: second }, { version: first }]), "current");
  assert.equal(migrationStatus(files, [{ version: first }]), "pending");
  assert.equal(migrationStatus(files, []), "pending");
  assert.equal(migrationStatus(files, [{ version: second }]), "diverged");
  assert.equal(migrationStatus(files, [{ version: first }, { version: first }]), "diverged");
  assert.equal(migrationStatus([], []), "diverged");
  assert.throws(() => migrationStatus(files, { migrations: [] }));
});

test("the release history check authenticates only to Supabase and fails closed without leaking API output", async (context) => {
  const original = process.env;
  const ref = "a".repeat(20);
  const token = randomUUID();
  const privateBody = randomUUID();
  process.env = { ...original, SUPABASE_PROJECT_REF: ref };
  context.after(() => { process.env = original; });

  let response = new Response(null, { status: 401 });
  const request = context.mock.method(globalThis, "fetch", async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    assert.equal(String(input), `https://api.supabase.com/v1/projects/${ref}/database/migrations`);
    assert.equal(init?.method, "GET");
    assert.equal(init.redirect, "error");
    assert.ok(new Headers(init.headers).get("authorization") === `Bearer ${token}`);
    return response;
  });
  for (const invalid of ["", "  ", `Bearer ${token}`, "sb_publishable_" + token, "sb_secret_" + token]) {
    process.env.SUPABASE_HISTORY_TOKEN = invalid;
    await assert.rejects(checkMigrations(), /raw Supabase Management API PAT/);
  }
  assert.equal(request.mock.callCount(), 0);

  process.env.SUPABASE_HISTORY_TOKEN = ` ${token}\n`;
  for (const [status, message] of [[401, /401.*expiry/], [403, /403.*database_migrations_read/], [503, /HTTP 503/]] as const) {
    response = new Response(privateBody, { status });
    await assert.rejects(checkMigrations(), (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.match(error.message, message);
      assert.ok(!error.message.includes(token) && !error.message.includes(privateBody));
      return true;
    });
  }
  response = Response.json([]);
  await assert.rejects(checkMigrations(), /pending/);
  response = Response.json(readdirSync("supabase/migrations")
    .filter(file => file.endsWith(".sql")).map(file => ({ version: file.slice(0, 14) })));
  await checkMigrations();
  assert.equal(request.mock.callCount(), 5);
});
