"use client";

import { useEffect, useState } from "react";
import { Loader2, AlertTriangle, Target, Search, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn, scoreColor } from "@/lib/utils";

interface ShortlistIssue {
  issue: string;
  severity: "high" | "medium" | "low";
  explanation: string;
  fix: string;
}

const SEVERITY_VARIANT: Record<ShortlistIssue["severity"], "destructive" | "warning" | "secondary"> = {
  high: "destructive",
  medium: "warning",
  low: "secondary",
};

interface JobDescription {
  jobTitle: string;
  requiredSkills: string[];
  preferredSkills: string[];
  experienceRequirements: string;
  tools: string[];
  responsibilities: string[];
}

interface JobMatch {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  partiallyMatchedSkills: string[];
  summary: string;
  jobDescription: JobDescription;
}

export default function JobMatchPage() {
  const [jdText, setJdText] = useState("");
  const [jobMatch, setJobMatch] = useState<JobMatch | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [diagnosis, setDiagnosis] = useState<{ issues: ShortlistIssue[]; disclaimer: string } | null>(null);
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagnosisError, setDiagnosisError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/job-match")
      .then((r) => r.json())
      .then((data) => setJobMatch(data.jobMatch))
      .finally(() => setLoading(false));
  }, []);

  async function handleAnalyze() {
    setError(null);
    setAnalyzing(true);
    try {
      const res = await fetch("/api/job-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescriptionText: jdText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to analyze job description.");
        return;
      }
      setJobMatch({ ...data.jobMatch, jobDescription: data.jobDescription });
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleDiagnose() {
    setDiagnosisError(null);
    setDiagnosing(true);
    try {
      const res = await fetch("/api/job-match/why-not-shortlisted", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setDiagnosisError(data.error ?? "Failed to run diagnosis.");
        return;
      }
      setDiagnosis(data.diagnosis);
    } catch {
      setDiagnosisError("Something went wrong. Please try again.");
    } finally {
      setDiagnosing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Job Match</h1>
        <p className="text-muted-foreground text-sm mt-1">Paste a job description to see how well you match.</p>
      </div>

      <Card>
        <CardContent className="p-6 space-y-4">
          <textarea
            className="w-full min-h-[180px] rounded-lg border border-input bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            placeholder="Paste the full job description here..."
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
          />
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" /> {error}
            </div>
          )}
          <Button onClick={handleAnalyze} disabled={analyzing || jdText.trim().length < 50}>
            {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Target className="h-4 w-4" />}
            {analyzing ? "Analyzing..." : "Analyze Match"}
          </Button>
        </CardContent>
      </Card>

      {loading ? (
        <div className="h-48 rounded-xl bg-secondary animate-pulse" />
      ) : jobMatch ? (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6 flex flex-col md:flex-row items-center gap-8">
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-2">Job Match Score</p>
                <p className={cn("text-5xl font-bold", scoreColor(jobMatch.matchScore))}>{jobMatch.matchScore}%</p>
              </div>
              <div className="flex-1">
                <p className="font-medium mb-1">{jobMatch.jobDescription?.jobTitle}</p>
                <p className="text-sm text-muted-foreground">{jobMatch.summary}</p>
              </div>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-success">Matched Skills</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {jobMatch.matchedSkills.length > 0 ? (
                  jobMatch.matchedSkills.map((s) => <Badge key={s} variant="success">{s}</Badge>)
                ) : (
                  <p className="text-sm text-muted-foreground">None yet.</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-warning">Partially Matched</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {jobMatch.partiallyMatchedSkills.length > 0 ? (
                  jobMatch.partiallyMatchedSkills.map((s) => <Badge key={s} variant="warning">{s}</Badge>)
                ) : (
                  <p className="text-sm text-muted-foreground">None.</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-destructive">Missing Skills</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {jobMatch.missingSkills.length > 0 ? (
                  jobMatch.missingSkills.map((s) => <Badge key={s} variant="destructive">{s}</Badge>)
                ) : (
                  <p className="text-sm text-muted-foreground">None — great coverage!</p>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Job Requirements</CardTitle>
              <CardDescription>Extracted from the job description you pasted.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div>
                <p className="font-medium mb-1">Required Skills</p>
                <div className="flex flex-wrap gap-2">
                  {jobMatch.jobDescription?.requiredSkills?.map((s) => <Badge key={s} variant="outline">{s}</Badge>)}
                </div>
              </div>
              <div>
                <p className="font-medium mb-1">Responsibilities</p>
                <ul className="list-disc list-inside text-muted-foreground space-y-1">
                  {jobMatch.jobDescription?.responsibilities?.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card className="border-primary/30">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Search className="h-4 w-4 text-primary" /> Why Am I Not Getting Shortlisted?
                </CardTitle>
                <CardDescription>AI-generated hypotheses based on your resume, GitHub, and this job match.</CardDescription>
              </div>
              <Button onClick={handleDiagnose} disabled={diagnosing} size="sm" variant="outline">
                {diagnosing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wrench className="h-4 w-4" />}
                Diagnose
              </Button>
            </CardHeader>
            {diagnosisError && (
              <CardContent className="pt-0">
                <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" /> {diagnosisError}
                </div>
              </CardContent>
            )}
            {diagnosis && (
              <CardContent className="space-y-4">
                {diagnosis.issues.map((issue, i) => (
                  <div key={i} className="rounded-lg border border-border p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant={SEVERITY_VARIANT[issue.severity]}>{issue.severity} severity</Badge>
                    </div>
                    <p className="font-medium text-sm mb-1">{issue.issue}</p>
                    <p className="text-sm text-muted-foreground mb-3">{issue.explanation}</p>
                    <div className="rounded-md bg-primary/5 p-3 text-sm">
                      <p className="text-xs font-semibold text-primary mb-1">FIX THIS</p>
                      {issue.fix}
                    </div>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground italic">{diagnosis.disclaimer}</p>
              </CardContent>
            )}
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            <Target className="h-10 w-10 mx-auto mb-4" />
            Paste a job description above to see your match score.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
