/**
 * Content-free error logging for production.
 *
 * SDK, database and parser errors can embed user content (resume text,
 * interview answers, profile data, model output, prompts) in their message,
 * body or attached properties. Logging the error object therefore risks
 * writing that content to production logs.
 *
 * This helper logs a strict allowlist only: a developer-written feature name,
 * HTTP status, error code/type, error class name, provider request id and a
 * few developer-supplied tokens. It never logs `message`, response bodies,
 * `failed_generation`, prompts, headers or stack traces — except for the
 * exact static strings our own code throws (KNOWN_STATIC_MESSAGES).
 *
 * Fields that originate from libraries must match a strict "protocol constant"
 * shape (e.g. `json_validate_failed`, `BadRequestError`, `req_abc123`). Values
 * containing spaces, '@', '.', '-' or other free-text characters are dropped.
 */

const FEATURE_RE = /^[a-z0-9]+(?:[/-][a-z0-9]+)*$/; // "job-match/why-not-shortlisted"
const STEP_RE = /^[a-z][a-z0-9_]{0,31}$/; // "ai_analysis"
const ERROR_NAME_RE = /^[A-Z][A-Za-z0-9]{0,63}$/; // "BadRequestError"
const CODE_RE = /^(?:[a-z][a-z0-9_]{0,63}|[A-Z][A-Z0-9_]{1,63})$/; // "json_validate_failed" | "ECONNRESET"
const REQUEST_ID_RE =
  /^(?:req_[A-Za-z0-9]{6,64}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
const MODES = new Set<string>(["json_schema", "json_object", "text"]);

// Exact, developer-written messages thrown by our own AI helper. Any other
// message is dropped because it may originate from a library or the user.
const KNOWN_STATIC_MESSAGES = new Set<string>([
  "Empty response from AI model",
  "AI model returned malformed JSON",
  "AI request failed after retries",
]);

export interface SafeLogContext {
  attempt?: number;
  maxAttempts?: number;
  mode?: "json_schema" | "json_object" | "text";
  /** Short developer-written token such as "extract_text" or "ai_analysis". */
  step?: string;
}

type SafeValue = string | number;

function matches(re: RegExp, value: unknown): string | undefined {
  return typeof value === "string" && re.test(value) ? value : undefined;
}

function safeInt(value: unknown, min: number, max: number): number | undefined {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
    ? value
    : undefined;
}

/** Reduces any thrown value to an allowlisted, content-free summary. */
export function describeError(error: unknown): Record<string, SafeValue> {
  if (error === null || typeof error !== "object") {
    return { errorKind: error === null ? "null" : typeof error };
  }

  const e = error as Record<string, unknown>;
  const out: Record<string, SafeValue> = {};

  const name = matches(ERROR_NAME_RE, e.name);
  if (name) out.errorName = name;

  const status = safeInt(e.status, 100, 599);
  if (status !== undefined) out.status = status;

  // Provider/library codes: snake_case or UPPER_SNAKE tokens (e.g.
  // "json_validate_failed", "ECONNRESET") or small integers (e.g. MongoDB 11000).
  const code = matches(CODE_RE, e.code) ?? safeInt(e.code, 0, 999999);
  if (code !== undefined) out.code = code;

  const type = matches(CODE_RE, e.type);
  if (type) out.type = type;

  const requestId = matches(REQUEST_ID_RE, e.requestID ?? e.request_id);
  if (requestId) out.requestId = requestId;

  if (typeof e.message === "string" && KNOWN_STATIC_MESSAGES.has(e.message)) {
    out.message = e.message;
  }

  return out;
}

/** Logs a failure using only allowlisted fields. Never throws. */
export function logSafeError(
  feature: string,
  error: unknown,
  context: SafeLogContext = {}
): void {
  try {
    const record: Record<string, SafeValue> = {
      feature: matches(FEATURE_RE, feature) ?? "unknown",
      ...describeError(error),
    };

    const step = matches(STEP_RE, context.step);
    if (step) record.step = step;
    if (typeof context.mode === "string" && MODES.has(context.mode)) {
      record.mode = context.mode;
    }
    const attempt = safeInt(context.attempt, 1, 100);
    if (attempt !== undefined) record.attempt = attempt;
    const maxAttempts = safeInt(context.maxAttempts, 1, 100);
    if (maxAttempts !== undefined) record.maxAttempts = maxAttempts;

    console.error("[error]", record);
  } catch {
    // Logging must never break a request, even if console itself throws.
    try {
      console.error("[error]", { feature: "unknown" });
    } catch {
      // ignore
    }
  }
}
