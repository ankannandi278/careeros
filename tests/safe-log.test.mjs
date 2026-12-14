// Run: npm run test:logging
// Works on any Node >= 18.18 (the minimum Next.js 15 supports): no type-stripping flags.
// The helper is compiled with the project's own `typescript` package, so the real source is tested.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import util from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "safe-log-test-"));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const compiledPath = path.join(tmp, "safe-log.mjs");
fs.writeFileSync(compiledPath, ts.transpileModule(fs.readFileSync(path.join(ROOT, "src/lib/safe-log.ts"), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText);
const { logSafeError, describeError } = await import(pathToFileURL(compiledPath).href);

// ===================== helper behaviour =====================
const S = {
  resume: "SECRET-RESUME-TEXT-1001", answer: "SECRET-INTERVIEW-ANSWER-1002", profile: "SECRET-PROFILE-jane.doe@example.com",
  raw: "SECRET-RAW-MODEL-OUTPUT-1004", failedGen: "SECRET-FAILED-GENERATION-1005", prompt: "SECRET-PROMPT-1006",
  apiKey: "gsk_SECRET-API-KEY-1007", auth: "Bearer SECRET-AUTH-HEADER-1008", password: "SECRET-PASSWORD-1009",
};
const ALL = Object.values(S);
const ALLOWED_KEYS = new Set(["feature","errorName","errorKind","status","code","type","requestId","message","step","mode","attempt","maxAttempts"]);

function capture(fn) {
  const original = console.error; const records = []; const lines = [];
  console.error = (...args) => { records.push(args); lines.push(args.map(a => typeof a === "string" ? a : util.inspect(a, { depth: 12, showHidden: true, maxStringLength: Infinity })).join(" ")); };
  try { fn(); } finally { console.error = original; }
  return { text: lines.join("\n"), records };
}
const assertNoSecrets = (text) => { for (const s of ALL) assert.ok(!text.includes(s), `leaked ${s}`); };

function fakeSdkError() {
  const err = new Error(`400 Failed to validate JSON ${S.failedGen} ${S.resume}`); err.name = "BadRequestError";
  Object.assign(err, {
    status: 400, code: "json_validate_failed", type: "invalid_request_error", requestID: "req_01abcXYZ",
    error: { message: S.resume, code: "json_validate_failed", failed_generation: S.failedGen + S.raw },
    headers: { authorization: S.auth, "x-api-key": S.apiKey },
    request: { headers: { Authorization: S.auth }, body: { messages: [{ role: "user", content: S.prompt + S.resume }] } },
    response: { body: S.raw }, cause: new Error(S.profile),
    profile: S.profile, answer: S.answer, resumeText: S.resume, apiKey: S.apiKey, body: { email: S.profile, password: S.password },
  });
  return err;
}

test("SDK-shaped error: keeps status/code/type/requestId, leaks nothing", () => {
  const { text } = capture(() => logSafeError("resume/upload", fakeSdkError(), { step: "ai_analysis", mode: "json_schema", attempt: 1, maxAttempts: 3 }));
  assertNoSecrets(text);
  for (const expected of ["resume/upload","BadRequestError","400","json_validate_failed","invalid_request_error","req_01abcXYZ","ai_analysis","json_schema"]) assert.ok(text.includes(expected), `missing ${expected}`);
});

test("never logs stack traces, headers, request/response bodies or causes", () => {
  const { text } = capture(() => logSafeError("chat", fakeSdkError()));
  assert.ok(!/\n\s+at\s/.test(text) && !text.includes("node:internal") && !text.includes(".mjs:"), "stack frame logged");
  for (const k of ["headers","request","response","cause","failed_generation","authorization","stack","body","password"]) assert.ok(!new RegExp(`\\b${k}\\b`, "i").test(text), `field ${k} appeared`);
});

test("logged record contains only allowlisted keys", () => {
  const { records } = capture(() => logSafeError("interview/answer", fakeSdkError(), { step: "evaluate" }));
  assert.equal(records.length, 1);
  for (const key of Object.keys(records[0][1])) assert.ok(ALLOWED_KEYS.has(key), `unexpected key ${key}`);
});

test("free-text messages are dropped; our own static messages are kept", () => {
  assert.deepEqual(describeError(new Error(`any message ${S.resume}`)), { errorName: "Error" });
  assert.equal(describeError(new Error("AI model returned malformed JSON")).message, "AI model returned malformed JSON");
  assert.equal(describeError(new Error("Empty response from AI model")).message, "Empty response from AI model");
  assert.equal(describeError(new Error("AI model returned malformed JSON " + S.raw)).message, undefined);
});

test("unsafe field values (newlines, spaces, PII, out-of-range, wrong types) are rejected", () => {
  const hostile = { name: `Bad\nName ${S.profile}`, code: `${S.resume}\n`, type: S.answer, status: 99999, requestID: `${S.apiKey} with spaces`, message: S.raw };
  const { text } = capture(() => logSafeError(`${S.profile}/feature`, hostile, { step: S.prompt, attempt: 1e9 }));
  assertNoSecrets(text); assert.ok(text.includes("unknown"));
  assert.deepEqual(describeError({ status: "400", code: { nested: S.resume }, type: 5 }), {});
});

test("library-originated fields must look like protocol constants", () => {
  assert.deepEqual(describeError({ name: "BadRequestError", code: "json_validate_failed", type: "invalid_request_error", requestID: "req_01abcXYZ" }),
    { errorName: "BadRequestError", code: "json_validate_failed", type: "invalid_request_error", requestId: "req_01abcXYZ" });
  assert.equal(describeError({ code: "ECONNRESET" }).code, "ECONNRESET");
  assert.equal(describeError({ requestID: "3f2b8c1e-9d4a-4b7e-8c21-5a6d7e8f9a0b" }).requestId, "3f2b8c1e-9d4a-4b7e-8c21-5a6d7e8f9a0b");
  for (const bad of [S.answer, S.profile, S.resume, "has space", "Mixed-Case", "a.b", "x@y.com", "", "a".repeat(80)])
    assert.deepEqual(describeError({ name: bad, code: bad, type: bad, requestID: bad }), {}, `accepted ${JSON.stringify(bad)}`);
  const { records } = capture(() => logSafeError("x", null, { mode: S.prompt, step: S.resume, attempt: 5000 }));
  assert.deepEqual(records[0][1], { feature: "x", errorKind: "null" });
});

test("non-object throwables are summarised by kind only", () => {
  for (const v of [S.resume, 42, true, undefined, Symbol(S.resume), 10n, () => S.resume]) assertNoSecrets(capture(() => logSafeError("roadmap", v)).text);
  assert.deepEqual(describeError(null), { errorKind: "null" });
  assert.deepEqual(describeError("x"), { errorKind: "string" });
});

test("Mongo-style duplicate-key error (message and keyValue contain the email): only numeric code kept", () => {
  const e = new Error(`E11000 duplicate key { email: "${S.profile}" }`); e.name = "MongoServerError"; e.code = 11000; e.keyValue = { email: S.profile };
  const { text } = capture(() => logSafeError("auth/signup", e, { step: "db_connect" }));
  assertNoSecrets(text); assert.ok(text.includes("11000") && text.includes("MongoServerError"));
});

test("never throws, whatever it is given", () => {
  const circular = { status: 502 }; circular.self = circular;
  const throwingGetter = { get status() { throw new Error(S.resume); }, get code() { throw new Error(S.resume); } };
  const throwingProxy = new Proxy({}, { get() { throw new Error(S.resume); }, has() { throw new Error("x"); }, ownKeys() { throw new Error("x"); } });
  const { proxy, revoke } = Proxy.revocable({}, {}); revoke();
  for (const v of [circular, throwingGetter, throwingProxy, proxy, Object.freeze({ status: 500, name: "Frozen" }), Object.create(null), new Array(5), new (class extends Error { get name() { throw new Error("x"); } })("m")]) {
    let text; assert.doesNotThrow(() => { ({ text } = capture(() => logSafeError("x", v, { step: "s" }))); }); assertNoSecrets(text);
  }
});

test("never throws even if console.error itself throws", () => {
  const original = console.error; console.error = () => { throw new Error("EPIPE"); };
  try { assert.doesNotThrow(() => logSafeError("x", new Error("y"))); } finally { console.error = original; }
});

// ===================== source scanner (deny-by-default) =====================
// Flags every use of `console` or process.stdout/stderr whose arguments reference anything outside a tiny
// allowlist of identifiers, plus any indirect use (`.catch(console.error)`, aliases, computed access).
// Limitations: a lexical scan, not a parser. Regex literals containing quote characters can desync the
// string masking, and values reaching a log through a *string* built elsewhere are not tracked.
const SAFE_IDENTS = new Set(["Math", "round", "delay", "status", "responseLength", "record", "feature"]);

function mask(src) { // blank out comments and string/template contents; keep length and newlines
  let out = "", i = 0, state = "code", quote = "";
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (state === "code") {
      if (c === "/" && n === "/") { state = "line"; out += "  "; i += 2; continue; }
      if (c === "/" && n === "*") { state = "block"; out += "  "; i += 2; continue; }
      if (c === '"' || c === "'" || c === "`") { state = "str"; quote = c; out += c; i++; continue; }
      out += c; i++; continue;
    }
    if (state === "line") { if (c === "\n") { state = "code"; out += c; } else out += " "; i++; continue; }
    if (state === "block") { if (c === "*" && n === "/") { state = "code"; out += "  "; i += 2; continue; } out += c === "\n" ? c : " "; i++; continue; }
    if (c === "\\") { out += " " + (n === "\n" ? "\n" : " "); i += 2; continue; }
    if (c === quote) { state = "code"; out += c; i++; continue; }
    out += c === "\n" ? c : " "; i++;
  }
  return out;
}
function readArgs(src, start) { // text between the call's parentheses
  let depth = 1, quote = null, i = start;
  for (; i < src.length && depth > 0; i++) {
    const c = src[i];
    if (quote) { if (c === "\\") i++; else if (c === quote) quote = null; }
    else if (c === '"' || c === "'" || c === "`") quote = c;
    else if (c === "(") depth++; else if (c === ")") depth--;
  }
  return src.slice(start, i - 1);
}
const codeOnly = (args) => args
  .replace(/`((?:[^`\\]|\\.)*)`/g, (_, body) => [...body.matchAll(/\$\{([^}]*)\}/g)].map(x => x[1]).join(" "))
  .replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, "")
  .replace(/\braw\.length\b/g, "");
function findUnsafeLogging(source, file) {
  const masked = mask(source), offenders = [], lineOf = (i) => source.slice(0, i).split("\n").length; let consoleUses = 0;
  for (const m of masked.matchAll(/\bconsole\b/g)) {
    consoleUses++; const call = masked.slice(m.index + 7).match(/^\s*\??\.\s*(\w+)\s*\(/); let reason = null;
    if (!call) reason = "indirect use of console (reference, alias or computed access)";
    else {
      const ids = [...codeOnly(readArgs(source, m.index + 7 + call[0].length)).matchAll(/[A-Za-z_$][\w$]*/g)].map(x => x[0]).filter(x => !SAFE_IDENTS.has(x));
      if (ids.length) reason = "arguments reference: " + [...new Set(ids)].join(", ");
    }
    if (reason) offenders.push(`${file}:${lineOf(m.index)}  ${reason}`);
  }
  for (const m of masked.matchAll(/\bprocess\s*\.\s*(stdout|stderr)\b/g)) offenders.push(`${file}:${lineOf(m.index)}  direct process.${m[1]} use`);
  return { offenders, consoleUses };
}


test("scanner self-test: flags unsafe logging patterns (no false negatives)", () => {
  const unsafe = {
    "raw error object": 'console.error(err);', "message + error": 'console.error("x", err)',
    "passed as callback": 'promise.catch(console.error)', "alias": 'const log = console.error; log(err)',
    "email interpolation": 'console.log(`user ${user.email}`)', "other console method": 'console.trace(e)',
    "computed access": 'console["error"](err)', "optional call": 'console?.error(err)', "stderr write": 'process.stderr.write(String(err))',
    "renamed variable": 'console.error(renamedVar)', "stringify profile": 'console.warn(JSON.stringify(profile))',
    "token in template": 'console.log(`link ${rawToken}`)', "console.dir": 'console.dir(body)',
  };
  for (const [name, code] of Object.entries(unsafe)) assert.ok(findUnsafeLogging(code, "x.ts").offenders.length > 0, `missed: ${name}`);
});

test("scanner self-test: accepts safe patterns and ignores comments/strings (no false positives)", () => {
  const safe = {
    "static string": 'console.error("[AI] static message")',
    "numeric context": 'console.log(`[AI] Groq returned ${status}. Retrying in ${Math.round(delay / 1000)}s...`)',
    "length only": 'console.error("[AI] Invalid", { responseLength: raw.length })',
    "sink": 'console.error("[error]", record)',
    "line comment": '// console.error(err)\nconst a = 1;', "block comment": '/* console.log(token) */',
    "inside a string": 'const s = "console.error(err)";', "inside a template": 'const s = `console.log(${x})`;',
  };
  for (const [name, code] of Object.entries(safe)) assert.deepEqual(findUnsafeLogging(code, "x.ts").offenders, [], `false positive: ${name}`);
});

test("scanner self-test: there are no logging exceptions (an environment-guarded token log is still flagged)", () => {
  const guarded = 'if (process.env.NODE_ENV === "development") {\n  console.log(`link ${rawToken}`);\n}';
  assert.ok(findUnsafeLogging(guarded, "src/app/api/auth/forgot-password/route.ts").offenders.length > 0);
});

function listFiles(dir) { return fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? listFiles(path.join(dir, d.name)) : /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(d.name) ? [path.join(dir, d.name)] : []); }

test("regression guard: no unsafe logging anywhere in src/", () => {
  const offenders = []; let files = 0, uses = 0, sinkUses = 0;
  for (const file of listFiles(path.join(ROOT, "src"))) {
    const rel = path.relative(ROOT, file).split(path.sep).join("/"); const r = findUnsafeLogging(fs.readFileSync(file, "utf8"), rel);
    files++; uses += r.consoleUses; offenders.push(...r.offenders); if (rel === "src/lib/safe-log.ts") sinkUses = r.consoleUses;
  }
  assert.deepEqual(offenders, [], "unsafe logging:\n" + offenders.join("\n"));
  assert.ok(files > 40 && uses >= 5 && sinkUses === 2, `scanner looks broken (files=${files}, console uses=${uses}, sink=${sinkUses})`);
});

test("forgot-password route never logs: no console/stdout use, rawToken is only generated and hashed, no email reference", () => {
  const src = fs.readFileSync(path.join(ROOT, "src/app/api/auth/forgot-password/route.ts"), "utf8");
  const code = src.split("\n").filter(l => !l.trim().startsWith("//")).join("\n"); // ignore comment lines
  assert.ok(!/\bconsole\b|process\s*\.\s*(stdout|stderr)|logSafeError/.test(code), "route must not log anything");
  assert.equal([...code.matchAll(/\brawToken\b/g)].length, 2, "rawToken may only be declared and hashed");
  assert.match(code, /\.update\(rawToken\)/);
  assert.ok(!/user\.email/.test(code), "route must not reference user.email");
});

test("auth routes log DB-connection failures only through logSafeError", () => {
  for (const name of ["signup", "login"]) {
    const src = fs.readFileSync(path.join(ROOT, `src/app/api/auth/${name}/route.ts`), "utf8");
    assert.ok(src.includes('import { logSafeError } from "@/lib/safe-log";'), `${name}: import missing`);
    assert.ok(src.includes(`logSafeError("auth/${name}", err, { step: "db_connect" });`), `${name}: call missing`);
    assert.ok(!/console\./.test(src), `${name}: console use`);
  }
});
