"use client";

import { useEffect, useState } from "react";
import { Loader2, AlertTriangle, MessageSquare, Send, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

type InterviewType = "technical" | "behavioral" | "hr" | "mixed";
type Difficulty = "easy" | "medium" | "hard";

interface Question {
  _id: string;
  question: string;
  category: string;
}

interface Evaluation {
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

interface PastInterview {
  _id: string;
  role: string;
  type: InterviewType;
  difficulty: Difficulty;
  status: "in_progress" | "completed";
  overallScore: number | null;
  completedAt: string | null;
}

const TYPES: InterviewType[] = ["technical", "behavioral", "hr", "mixed"];
const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

export default function MockInterviewPage() {
  const [stage, setStage] = useState<"setup" | "live" | "done">("setup");
  const [role, setRole] = useState("");
  const [type, setType] = useState<InterviewType>("technical");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [interviewId, setInterviewId] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lastEvaluation, setLastEvaluation] = useState<Evaluation | null>(null);
  const [finalScore, setFinalScore] = useState<number | null>(null);
  const [questionNum, setQuestionNum] = useState(1);

  const [history, setHistory] = useState<PastInterview[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    fetch("/api/interview")
      .then((r) => r.json())
      .then((data) => setHistory(data.interviews ?? []))
      .finally(() => setLoadingHistory(false));
  }, []);

  async function handleStart() {
    setError(null);
    setStarting(true);
    try {
      const res = await fetch("/api/interview/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: role || undefined, type, difficulty }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to start interview.");
        return;
      }
      setInterviewId(data.interview._id);
      setCurrentQuestion(data.question);
      setQuestionNum(1);
      setLastEvaluation(null);
      setStage("live");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setStarting(false);
    }
  }

  async function handleSubmitAnswer() {
    if (!interviewId || !currentQuestion || !answer.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/interview/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interviewId, questionId: currentQuestion._id, answer }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to submit answer.");
        return;
      }
      setLastEvaluation(data.evaluation);
      if (data.interviewCompleted) {
        setFinalScore(data.interview.overallScore);
        setStage("done");
      } else {
        setCurrentQuestion(data.nextQuestion);
        setQuestionNum((n) => n + 1);
        setAnswer("");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function resetToSetup() {
    setStage("setup");
    setInterviewId(null);
    setCurrentQuestion(null);
    setAnswer("");
    setLastEvaluation(null);
    setFinalScore(null);
    fetch("/api/interview").then((r) => r.json()).then((data) => setHistory(data.interviews ?? []));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">AI Mock Interview</h1>
        <p className="text-muted-foreground text-sm mt-1">Practice with realistic questions, scored by AI.</p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" /> {error}
        </div>
      )}

      {stage === "setup" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Start a Session</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <input
              className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm"
              placeholder="Target role (e.g. Backend Engineer) — uses your profile role if left blank"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />
            <div>
              <p className="text-sm font-medium mb-2">Interview type</p>
              <div className="flex flex-wrap gap-2">
                {TYPES.map((t) => (
                  <button
                    key={t}
                    onClick={() => setType(t)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-sm border capitalize transition-colors",
                      type === t ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-accent"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium mb-2">Difficulty</p>
              <div className="flex flex-wrap gap-2">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-sm border capitalize transition-colors",
                      difficulty === d ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-accent"
                    )}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <Button onClick={handleStart} disabled={starting}>
              {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquare className="h-4 w-4" />}
              Start Interview
            </Button>
          </CardContent>
        </Card>
      )}

      {stage === "live" && currentQuestion && (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-3">
                <Badge variant="outline">Question {questionNum} / 6</Badge>
                <Badge variant="secondary">{currentQuestion.category}</Badge>
              </div>
              <p className="text-lg font-medium">{currentQuestion.question}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 space-y-4">
              <textarea
                className="w-full min-h-[160px] rounded-lg border border-input bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                placeholder="Type your answer..."
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
              />
              <Button onClick={handleSubmitAnswer} disabled={submitting || !answer.trim()}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Submit Answer
              </Button>
            </CardContent>
          </Card>

          {lastEvaluation && <EvaluationCard evaluation={lastEvaluation} />}
        </div>
      )}

      {stage === "done" && (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-sm text-muted-foreground mb-2">Interview Complete</p>
              <p className="text-5xl font-bold">{finalScore?.toFixed(1)}<span className="text-lg text-muted-foreground">/10</span></p>
              <Button className="mt-6" onClick={resetToSetup}>Start Another</Button>
            </CardContent>
          </Card>
          {lastEvaluation && <EvaluationCard evaluation={lastEvaluation} title="Final Question Feedback" />}
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <History className="h-4 w-4" />
          <CardTitle className="text-base">Interview History</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingHistory ? (
            <div className="h-24 rounded-lg bg-secondary animate-pulse" />
          ) : history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No interviews yet.</p>
          ) : (
            <div className="space-y-2">
              {history.map((h) => (
                <div key={h._id} className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
                  <div>
                    <p className="font-medium">{h.role}</p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {h.type} · {h.difficulty} {h.completedAt && `· ${format(new Date(h.completedAt), "MMM d, yyyy")}`}
                    </p>
                  </div>
                  {h.status === "completed" ? (
                    <Badge variant={h.overallScore && h.overallScore >= 7 ? "success" : h.overallScore && h.overallScore >= 5 ? "warning" : "destructive"}>
                      {h.overallScore?.toFixed(1)}/10
                    </Badge>
                  ) : (
                    <Badge variant="outline">In progress</Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function EvaluationCard({ evaluation, title = "Feedback" }: { evaluation: Evaluation; title?: string }) {
  const dims: Array<[string, number]> = [
    ["Technical Correctness", evaluation.technicalCorrectness],
    ["Communication", evaluation.communication],
    ["Relevance", evaluation.relevance],
    ["Confidence", evaluation.confidence],
    ["Structure", evaluation.structure],
  ];
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">{title}</CardTitle>
        <Badge variant={evaluation.score >= 7 ? "success" : evaluation.score >= 5 ? "warning" : "destructive"}>
          {evaluation.score}/10
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {dims.map(([label, val]) => (
            <div key={label} className="text-center rounded-lg bg-secondary/50 p-2">
              <p className="text-lg font-bold">{val}</p>
              <p className="text-[11px] text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
        <div className="grid sm:grid-cols-2 gap-3 text-sm">
          <div className="rounded-md bg-success/10 p-3">
            <p className="text-xs font-semibold text-success mb-1">WHAT WAS GOOD</p>
            <ul className="list-disc list-inside space-y-0.5">{evaluation.whatWasGood.map((g, i) => <li key={i}>{g}</li>)}</ul>
          </div>
          <div className="rounded-md bg-destructive/10 p-3">
            <p className="text-xs font-semibold text-destructive mb-1">WHAT WAS WEAK</p>
            <ul className="list-disc list-inside space-y-0.5">{evaluation.whatWasWeak.map((w, i) => <li key={i}>{w}</li>)}</ul>
          </div>
        </div>
        <div className="rounded-md bg-primary/5 p-3 text-sm">
          <p className="text-xs font-semibold text-primary mb-1">BETTER ANSWER STRUCTURE</p>
          {evaluation.betterAnswerStructure}
        </div>
        <div className="rounded-md bg-secondary/60 p-3 text-sm">
          <p className="text-xs font-semibold text-muted-foreground mb-1">SUGGESTED IMPROVED ANSWER</p>
          {evaluation.suggestedImprovedAnswer}
        </div>
      </CardContent>
    </Card>
  );
}
