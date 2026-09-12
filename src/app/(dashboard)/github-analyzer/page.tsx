"use client";

import { useEffect, useState } from "react";
import { Loader2, AlertTriangle, Github, Star, GitFork, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn, scoreColor } from "@/lib/utils";

interface Analysis {
  username: string;
  repoCount: number;
  languages: Record<string, number>;
  totalStars: number;
  totalForks: number;
  reposWithReadme: number;
  recentActivityCount: number;
  strengthScore: number;
  strengths: string[];
  weaknesses: string[];
  recommendedImprovements: string[];
  recommendedProjects: string[];
  summary: string;
}

export default function GitHubAnalyzerPage() {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/github/analyze")
      .then((r) => r.json())
      .then((data) => setAnalysis(data.analysis))
      .finally(() => setLoading(false));
  }, []);

  async function handleAnalyze() {
    setError(null);
    setAnalyzing(true);
    try {
      const res = await fetch("/api/github/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to analyze GitHub profile.");
        return;
      }
      setAnalysis(data.analysis);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  }

  const topLanguages = analysis
    ? Object.entries(analysis.languages).sort((a, b) => b[1] - a[1]).slice(0, 6)
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">GitHub Analyzer</h1>
        <p className="text-muted-foreground text-sm mt-1">Real analysis of your public repositories.</p>
      </div>

      <Card>
        <CardContent className="p-6 flex flex-col sm:flex-row gap-3">
          <Input
            placeholder={analysis?.username ? `Currently: ${analysis.username}` : "GitHub username"}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="flex-1"
          />
          <Button onClick={handleAnalyze} disabled={analyzing}>
            {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Github className="h-4 w-4" />}
            {analysis ? "Re-analyze" : "Analyze GitHub"}
          </Button>
        </CardContent>
      </Card>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" /> {error}
        </div>
      )}

      {loading ? (
        <div className="h-48 rounded-xl bg-secondary animate-pulse" />
      ) : analysis ? (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-4 gap-4">
            <Card className="lg:col-span-1">
              <CardContent className="p-6 text-center">
                <p className="text-sm text-muted-foreground mb-2">GitHub Strength Score</p>
                <p className={cn("text-5xl font-bold", scoreColor(analysis.strengthScore))}>{analysis.strengthScore}</p>
                <p className="text-xs text-muted-foreground mt-1">/ 100</p>
              </CardContent>
            </Card>
            <Card className="lg:col-span-3">
              <CardContent className="p-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Stat icon={Github} label="Repositories" value={analysis.repoCount} />
                <Stat icon={Star} label="Total Stars" value={analysis.totalStars} />
                <Stat icon={GitFork} label="Total Forks" value={analysis.totalForks} />
                <Stat icon={Activity} label="Active (30d)" value={analysis.recentActivityCount} />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Languages</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {topLanguages.map(([lang, count]) => (
                <Badge key={lang} variant="secondary">{lang} · {count}</Badge>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <p className="text-sm text-muted-foreground">{analysis.summary}</p>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle className="text-sm text-success">Strengths</CardTitle></CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  {analysis.strengths.map((s, i) => <li key={i} className="flex gap-2"><span className="text-success">+</span>{s}</li>)}
                </ul>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm text-destructive">Weaknesses</CardTitle></CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  {analysis.weaknesses.map((w, i) => <li key={i} className="flex gap-2"><span className="text-destructive">–</span>{w}</li>)}
                </ul>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recommended Improvements</CardTitle>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-muted-foreground mb-2">DO THIS NEXT</p>
                <ul className="space-y-1 text-sm list-disc list-inside text-muted-foreground">
                  {analysis.recommendedImprovements.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground mb-2">RECOMMENDED PROJECTS</p>
                <ul className="space-y-1 text-sm list-disc list-inside text-muted-foreground">
                  {analysis.recommendedProjects.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            <Github className="h-10 w-10 mx-auto mb-4" />
            Enter a GitHub username above to analyze your portfolio.
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Github; label: string; value: number }) {
  return (
    <div>
      <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
        <Icon className="h-3.5 w-3.5" /> {label}
      </div>
      <p className="text-xl font-bold">{value}</p>
    </div>
  );
}
