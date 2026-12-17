import OpenAI from "openai";
import { logSafeError } from "@/lib/safe-log";

const apiKey = process.env.GROQ_API_KEY;
const model = process.env.GROQ_MODEL ?? "openai/gpt-oss-20b";

let client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!apiKey) {
    throw new Error(
      "GROQ_API_KEY is not configured. Set it in .env.local (server-side only)."
    );
  }

  if (!client) {
    client = new OpenAI({
      apiKey,
      baseURL: "https://api.groq.com/openai/v1",
    });
  }

  return client;
}

// ---------------------------------------------------------------------------
// AI Retry Helper
// ---------------------------------------------------------------------------

/**
 * Groq retry strategy:
 *
 * 429 = Rate limit
 * 500/502/503/504 = Temporary server errors
 *
 * We do NOT aggressively retry 429 because repeated requests can
 * make rate limiting worse.
 */
async function withRetry<T>(
  operation: () => Promise<T>,
  maxAttempts = 3
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;

      const status = error?.status;

      logSafeError("groq", error, { attempt, maxAttempts });

      // 429 = rate limit.
      // Do not repeatedly hammer the API.
      if (status === 429) {
        throw error;
      }

      // Retry only temporary server-side errors.
      const retryable =
        status === 500 ||
        status === 502 ||
        status === 503 ||
        status === 504;

      if (!retryable || attempt === maxAttempts) {
        throw error;
      }

      const exponentialDelay = 1000 * 2 ** (attempt - 1);
      const jitter = Math.floor(Math.random() * 300);

      const delay = Math.min(
        exponentialDelay + jitter,
        5000
      );

      console.log(
        `[AI] Groq returned ${status}. Retrying in ${Math.round(
          delay / 1000
        )}s...`
      );

      await new Promise((resolve) =>
        setTimeout(resolve, delay)
      );
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("AI request failed after retries");
}

// ---------------------------------------------------------------------------
// Generic JSON Completion
// ---------------------------------------------------------------------------

async function completeJSON<T>(params: {
  system: string;
  user: string;
  temperature?: number;
  schema?: Record<string, unknown>;
  schemaName?: string;
}): Promise<T> {
  const client = getClient();

  const messages = [
    { role: "system" as const, content: `${params.system}

Return one valid JSON object only. Do not use markdown or code fences.` },
    { role: "user" as const, content: params.user },
  ];

  async function request(responseFormat?: { type: "json_object" }): Promise<string> {
    const completion = await withRetry(() =>
     client.chat.completions.create({
  model,
  max_completion_tokens: 8192,
  reasoning_effort: "low",
  temperature: params.temperature ?? 0,
        ...(responseFormat ? { response_format: responseFormat } : {}),
        messages,
      })
    );
    const content = completion.choices[0]?.message?.content;
    if (!content?.trim()) throw new Error("Empty response from AI model");
    return content;
  }

  function parse(raw: string): T {
    // Tolerate models that wrap otherwise valid JSON in markdown fences or
    // explanatory text, while still requiring a parseable JSON object.
    const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    const first = cleaned.indexOf("{");
    const last = cleaned.lastIndexOf("}");
    const candidate = first >= 0 && last > first ? cleaned.slice(first, last + 1) : cleaned;
    try {
      return JSON.parse(candidate) as T;
    } catch {
      console.error("[AI] Invalid JSON returned by Groq", { responseLength: raw.length });
      throw new Error("AI model returned malformed JSON");
    }
  }

  // Groq's strict JSON schema validation can reject otherwise supported model
  // outputs. Use JSON object mode, then a plain completion as a final fallback.
  if (params.schema) {
    try {
      const completion = await withRetry(() =>
       client.chat.completions.create({
  model,
  max_completion_tokens: 8192,
  reasoning_effort: "low",
  temperature: params.temperature ?? 0,
  response_format: {
    type: "json_schema",
            json_schema: {
              name: params.schemaName ?? "response",
              strict: true,
              schema: params.schema,
            },
          },
          messages,
        })
      );
      const content = completion.choices[0]?.message?.content;
      if (!content?.trim()) throw new Error("Empty response from AI model");
      return parse(content);
    } catch (error: any) {
      logSafeError("groq", error, { mode: "json_schema" });
      if (error?.status !== 400) throw error;
      console.warn("[AI] Structured output rejected; falling back to JSON object mode.");
    }
  }

  try {
    return parse(await request({ type: "json_object" }));
  } catch (error: any) {
    logSafeError("groq", error, { mode: "json_object" });
    // Some model/provider combinations reject response_format itself. Retry
    // once without it; parsing still enforces a JSON response.
    if (error?.status !== 400) throw error;
    console.warn("[AI] JSON object mode rejected; falling back to prompt-constrained JSON.");
    return parse(await request());
  }
}

// ---------------------------------------------------------------------------
// Resume Analysis
// ---------------------------------------------------------------------------

export interface ResumeAnalysisResult {
  overallScore: number;
  atsScore: number;
  technicalSkillsScore: number;
  projectScore: number;
  experienceScore: number;
  educationScore: number;
  keywordScore: number;

  extractedSkills: string[];

  weaknesses: Array<{
    category: string;
    problem: string;
    whyItMatters: string;
    suggestedImprovement: string;
    exampleImprovement: string;
  }>;

  missingKeywords: string[];

  formattingIssues: string[];
}

const RESUME_ANALYSIS_SYSTEM_PROMPT = `
You are a senior technical recruiter and resume auditor for CareerOS.

Analyze ONLY the resume text provided.

Do not invent:
- experience
- skills
- certifications
- achievements
- metrics
- companies
- job titles
- education
- technologies

Every weakness must reference something actually present or actually absent
in the resume.

Score each dimension from 0-100.

Return STRICT JSON matching this exact shape:

{
  "overallScore": number,
  "atsScore": number,
  "technicalSkillsScore": number,
  "projectScore": number,
  "experienceScore": number,
  "educationScore": number,
  "keywordScore": number,
  "extractedSkills": string[],
  "weaknesses": [
    {
      "category": string,
      "problem": string,
      "whyItMatters": string,
      "suggestedImprovement": string,
      "exampleImprovement": string
    }
  ],
  "missingKeywords": string[],
  "formattingIssues": string[]
}
`;

export async function analyzeResume(
  resumeText: string,
  targetRole?: string
): Promise<ResumeAnalysisResult> {
  return completeJSON<ResumeAnalysisResult>({
    schemaName: "resume_analysis",

    schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        overallScore: {
          type: "number",
        },

        atsScore: {
          type: "number",
        },

        technicalSkillsScore: {
          type: "number",
        },

        projectScore: {
          type: "number",
        },

        experienceScore: {
          type: "number",
        },

        educationScore: {
          type: "number",
        },

        keywordScore: {
          type: "number",
        },

        extractedSkills: {
          type: "array",
          items: {
            type: "string",
          },
        },

        weaknesses: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              category: {
                type: "string",
              },

              problem: {
                type: "string",
              },

              whyItMatters: {
                type: "string",
              },

              suggestedImprovement: {
                type: "string",
              },

              exampleImprovement: {
                type: "string",
              },
            },

            required: [
              "category",
              "problem",
              "whyItMatters",
              "suggestedImprovement",
              "exampleImprovement",
            ],
          },
        },

        missingKeywords: {
          type: "array",
          items: {
            type: "string",
          },
        },

        formattingIssues: {
          type: "array",
          items: {
            type: "string",
          },
        },
      },

      required: [
        "overallScore",
        "atsScore",
        "technicalSkillsScore",
        "projectScore",
        "experienceScore",
        "educationScore",
        "keywordScore",
        "extractedSkills",
        "weaknesses",
        "missingKeywords",
        "formattingIssues",
      ],
    },

    system: RESUME_ANALYSIS_SYSTEM_PROMPT,

    user: `
Target role: ${targetRole ?? "Not specified"}

Resume text:
"""
${resumeText}
"""
`,
temperature: 0,
  });
}

// ---------------------------------------------------------------------------
// Improved Resume
// ---------------------------------------------------------------------------

export interface ImprovedResumeResult {
  improvedSections: Array<{
    sectionTitle: string;
    original: string;
    improved: string;
    changesExplained: string;
  }>;

  disclaimer: string;
}

export async function generateImprovedResume(
  resumeText: string,
  analysis: ResumeAnalysisResult
): Promise<ImprovedResumeResult> {
  return completeJSON<ImprovedResumeResult>({
    system: `
You rewrite weak resume bullet points to be more impact-driven.

Use ONLY facts already present in the original resume.

Never fabricate:
- metrics
- company names
- job titles
- dates
- technologies
- achievements

If a stronger version needs a metric that is not provided,
use a bracketed placeholder such as:

[quantify: e.g. reduced load time by X%]

Return STRICT JSON:

{
  "improvedSections": [
    {
      "sectionTitle": string,
      "original": string,
      "improved": string,
      "changesExplained": string
    }
  ],
  "disclaimer": string
}
`,

    user: `
Original resume:
"""
${resumeText}
"""

Known weaknesses:
${JSON.stringify(analysis.weaknesses)}
`,
  });
}

// ---------------------------------------------------------------------------
// Job Description Analysis
// ---------------------------------------------------------------------------

export interface JobDescriptionExtract {
  jobTitle: string;
  requiredSkills: string[];
  preferredSkills: string[];
  experienceRequirements: string;
  tools: string[];
  responsibilities: string[];
  keywords: string[];
}

export async function extractJobDescription(
  jdText: string
): Promise<JobDescriptionExtract> {
  return completeJSON<JobDescriptionExtract>({
    system: `
Extract structured fields from the provided job description.

Return STRICT JSON:

{
  "jobTitle": string,
  "requiredSkills": string[],
  "preferredSkills": string[],
  "experienceRequirements": string,
  "tools": string[],
  "responsibilities": string[],
  "keywords": string[]
}
`,

    user: jdText,
  });
}

// ---------------------------------------------------------------------------
// Job Matching
// ---------------------------------------------------------------------------

export interface JobMatchResult {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  partiallyMatchedSkills: string[];
  summary: string;
}

export async function matchProfileToJob(
  userSkills: string[],
  job: JobDescriptionExtract
): Promise<JobMatchResult> {
  return completeJSON<JobMatchResult>({
    system: `
Compare a candidate's skills against a job's required and preferred skills.

matchScore must be 0-100.

A skill counts as partiallyMatched if the candidate has a closely related
skill but not the exact requested skill.

Example:
Candidate has Django
Job wants FastAPI

Return STRICT JSON:

{
  "matchScore": number,
  "matchedSkills": string[],
  "missingSkills": string[],
  "partiallyMatchedSkills": string[],
  "summary": string
}
`,

    user: `
Candidate skills:
${JSON.stringify(userSkills)}

Job requirements:
${JSON.stringify(job)}
`,
  });
}

// ---------------------------------------------------------------------------
// Skill Gap Analysis
// ---------------------------------------------------------------------------

export interface SkillGapItem {
  skill: string;

  status:
    | "strong"
    | "intermediate"
    | "missing";

  importance:
    | "critical"
    | "high"
    | "medium"
    | "low";

  recommendedLearningOrder: number;

  estimatedDifficulty:
    | "beginner"
    | "intermediate"
    | "advanced";

  recommendedProject: string;

  interviewImportance:
    | "critical"
    | "high"
    | "medium"
    | "low";
}

export async function generateSkillGapReport(
  currentSkills: string[],
  targetRole: string
): Promise<{
  items: SkillGapItem[];
  summary: string;
}> {
  return completeJSON<{
  items: SkillGapItem[];
  summary: string;
}>({
  system: `
You are a career-skills advisor.

Analyze the candidate's current skills and target role.

Return ONLY a JSON object with exactly these fields:

{
  "items": [
    {
      "skill": "string",
      "status": "strong",
      "importance": "high",
      "recommendedLearningOrder": 1,
      "estimatedDifficulty": "intermediate",
      "recommendedProject": "string",
      "interviewImportance": "high"
    }
  ],
  "summary": "string"
}

Rules:
- Include 8 to 15 genuinely relevant skills.
- "status" MUST be exactly one of:
  "strong", "intermediate", "missing"
- "importance" MUST be exactly one of:
  "critical", "high", "medium", "low"
- "estimatedDifficulty" MUST be exactly one of:
  "beginner", "intermediate", "advanced"
- "interviewImportance" MUST be exactly one of:
  "critical", "high", "medium", "low"
- "recommendedLearningOrder" MUST be a number.
- "recommendedProject" MUST be a string.
- "summary" MUST be a string.
- Do not add any extra fields.
- Do not return markdown.
- Return valid JSON only.
`,

  user: `
Candidate current skills:
${JSON.stringify(currentSkills)}

Target role:
${JSON.stringify(targetRole)}
`,
});
}

// ---------------------------------------------------------------------------
// Career Roadmap
// ---------------------------------------------------------------------------

export interface RoadmapPhase {
  phaseNumber: number;
  title: string;
  description: string;
  skills: string[];

  status:
    | "not_started"
    | "in_progress"
    | "completed";

  priority:
    | "high"
    | "medium"
    | "low";

  projectRecommendation: string;
  estimatedTime: string;
}

export async function generateRoadmap(input: {
  currentSkills: string[];
  education: string;
  experience: string;
  targetRole: string;
}): Promise<{
  phases: RoadmapPhase[];
}> {
  return completeJSON({
    system: `
Generate a personalized sequential career roadmap.

The roadmap should take the candidate from their current state
to job-ready for the target role.

Generate 5-8 phases.

Every phase must initially have:

"status": "not_started"

Return STRICT JSON:

{
  "phases": [
    {
      "phaseNumber": number,
      "title": string,
      "description": string,
      "skills": string[],
      "status": "not_started",
      "priority": "high"|"medium"|"low",
      "projectRecommendation": string,
      "estimatedTime": string
    }
  ]
}
`,

    user: JSON.stringify(input),
  });
}

// ---------------------------------------------------------------------------
// GitHub Analysis
// ---------------------------------------------------------------------------

export interface GitHubAnalysisResult {
  strengthScore: number;
  strengths: string[];
  weaknesses: string[];
  recommendedImprovements: string[];
  recommendedProjects: string[];
  summary: string;
}

export async function analyzeGitHubProfile(githubData: {
  repoCount: number;

  languages: Record<string, number>;

  totalStars: number;
  totalForks: number;

  reposWithReadme: number;

  recentActivityCount: number;

  repoSamples: Array<{
    name: string;
    description: string | null;
    language: string | null;
    stars: number;
  }>;
}): Promise<GitHubAnalysisResult> {
  return completeJSON({
    system: `
You audit a developer's GitHub portfolio.

Use ONLY the real data provided.

Never invent:
- repository names
- repository counts
- stars
- forks
- languages
- activity
- technologies

Score strengthScore from 0-100.

Return STRICT JSON:

{
  "strengthScore": number,
  "strengths": string[],
  "weaknesses": string[],
  "recommendedImprovements": string[],
  "recommendedProjects": string[],
  "summary": string
}
`,

    user: JSON.stringify(githubData),
  });
}

// ---------------------------------------------------------------------------
// Project Recommendation Engine
// ---------------------------------------------------------------------------

export interface ProjectRecommendationResult {
  title: string;
  problemStatement: string;

  difficulty:
    | "beginner"
    | "intermediate"
    | "advanced";

  requiredTechnologies: string[];

  features: string[];

  skillsDemonstrated: string[];

  resumeImpact: string;

  suggestedGithubStructure: string[];
}

export async function generateProjectRecommendations(input: {
  targetRole: string;
  currentSkills: string[];
  missingSkills: string[];
  existingTitles?: string[];
  count?: number;
}): Promise<{
  projects: ProjectRecommendationResult[];
}> {
  return completeJSON({
    system: `
Recommend portfolio projects that would strengthen a candidate's
application for their target role.

Prioritize projects that demonstrate their missing or weak skills.

Return STRICT JSON:

{
  "projects": [
    {
      "title": string,
      "problemStatement": string,
      "difficulty": "beginner"|"intermediate"|"advanced",
      "requiredTechnologies": string[],
      "features": string[],
      "skillsDemonstrated": string[],
      "resumeImpact": string,
      "suggestedGithubStructure": string[]
    }
  ]
}

Generate ${input.count ?? 4} distinct projects.
Do not repeat or closely imitate any title in the excluded list.
Each project must solve a meaningfully different problem and showcase a
different combination of features. Avoid superficial title variations.
`,

    user: JSON.stringify(input),
  });
}

// ---------------------------------------------------------------------------
// Mock Interview
// ---------------------------------------------------------------------------

export async function generateInterviewQuestion(input: {
  role: string;

  type:
    | "technical"
    | "behavioral"
    | "hr"
    | "mixed";

  difficulty:
    | "easy"
    | "medium"
    | "hard";

  previousQuestions: string[];
}): Promise<{
  question: string;
  category: string;
}> {
  return completeJSON({
    system: `
Generate one interview question at a time for a mock interview.

Do not repeat previous questions.

Return STRICT JSON:

{
  "question": string,
  "category": string
}
`,

    user: JSON.stringify(input),
  });
}

// ---------------------------------------------------------------------------
// Interview Evaluation
// ---------------------------------------------------------------------------

export interface InterviewEvaluation {
  score: number;
  technicalCorrectness: number;
  communication: number;
  relevance: number;
  confidence: number;
  structure: number;

  whatWasGood: string[];

  whatWasWeak: string[];

  betterAnswerStructure: string;

  suggestedImprovedAnswer: string;
}

export async function evaluateInterviewAnswer(input: {
  question: string;
  answer: string;
  role: string;
}): Promise<InterviewEvaluation> {
  return completeJSON({
    system: `
Evaluate a mock-interview answer.

The overall score and every sub-dimension must be 0-10.

Return STRICT JSON:

{
  "score": number,
  "technicalCorrectness": number,
  "communication": number,
  "relevance": number,
  "confidence": number,
  "structure": number,
  "whatWasGood": string[],
  "whatWasWeak": string[],
  "betterAnswerStructure": string,
  "suggestedImprovedAnswer": string
}
`,

    user: JSON.stringify(input),
  });
}

// ---------------------------------------------------------------------------
// Why Am I Not Getting Shortlisted?
// ---------------------------------------------------------------------------

export interface ShortlistDiagnosis {
  issues: Array<{
    issue: string;

    severity:
      | "high"
      | "medium"
      | "low";

    explanation: string;

    fix: string;
  }>;

  disclaimer: string;
}

export async function diagnoseShortlistingIssues(input: {
  resumeAnalysis: ResumeAnalysisResult;
  jobMatch: JobMatchResult;
  githubAnalysis?: GitHubAnalysisResult;
}): Promise<ShortlistDiagnosis> {
  return completeJSON({
    system: `
Based on resume analysis, job match, and optionally GitHub analysis,
identify likely reasons a candidate is not getting shortlisted.

These are AI-generated hypotheses.

They are NOT guaranteed hiring outcomes.

The disclaimer field must explicitly say this.

Return STRICT JSON:

{
  "issues": [
    {
      "issue": string,
      "severity": "high"|"medium"|"low",
      "explanation": string,
      "fix": string
    }
  ],
  "disclaimer": string
}
`,

    user: JSON.stringify(input),
  });
}

// ---------------------------------------------------------------------------
// Ask CareerOS
// ---------------------------------------------------------------------------

export async function askCareerAssistant(input: {
  question: string;

  context: Record<string, unknown>;

  conversationHistory: Array<{
    role: "user" | "assistant";
    content: string;
  }>;
}): Promise<string> {
  const completion = await withRetry(() =>
    getClient().chat.completions.create({
      model,

      messages: [
        {
          role: "system",

          content: `
You are "Ask CareerOS", a career assistant.

Use the provided user context:
- profile
- resume analysis
- skill gaps
- roadmap
- scores

Give specific and grounded answers.

If context is missing for what is being asked,
say so and suggest which CareerOS feature should be used.

For example:
"Run the Resume Analyzer first."

Never claim certainty about hiring outcomes.

User context:
${JSON.stringify(input.context)}
`,
        },

        ...input.conversationHistory,

        {
          role: "user",
          content: input.question,
        },
      ],
    })
  );

  return (
    completion.choices[0]?.message?.content ??
    "I couldn't generate a response — please try again."
  );
}