"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Target,
  Github,
  MessageSquare,
  ArrowRight,
  ListChecks,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScoreRing } from "@/components/dashboard/score-ring";
import { MetricCard } from "@/components/dashboard/metric-card";
import { format } from "date-fns";

interface CareerScoreData {
  latest: {
    overallScore: number;
    breakdown: Record<string, number>;
    strongestArea: string;
    weakestArea: string;
    recommendedNextAction: string;
  };
  history: Array<{ overallScore: number; createdAt: string }>;
}

interface SummaryData {
  resumeScore: number | null;
  atsScore: number | null;
  githubStrength: number | null;
  jobMatchScore: number | null;
  lastInterviewScore: number | null;
  interviewHistory: Array<{ date: string; score: number; role: string }>;
  targetRole: string;
  priorities: string[];
}

export default function DashboardPage() {
  const [careerScore, setCareerScore] = useState<CareerScoreData | null>(null);
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/career-score").then((r) => r.json()),
      fetch("/api/dashboard/summary").then((r) => r.json()),
    ])
      .then(([cs, sm]) => {
        setCareerScore(cs);
        setSummary(sm);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <DashboardSkeleton />;
  if (!careerScore || !summary) return <p className="text-muted-foreground">Couldn&apos;t load dashboard data.</p>;

  const breakdownData = Object.entries(careerScore.latest.breakdown).map(([key, value]) => ({
    name: key.charAt(0).toUpperCase() + key.slice(1),
    value,
  }));

  const trendData = careerScore.history.map((h) => ({
    date: format(new Date(h.createdAt), "MMM d"),
    score: h.overallScore,
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Your Career Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Target role: <span className="text-foreground font-medium">{summary.targetRole}</span>
          </p>
        </div>
        <Button asChild>
          <Link href="/ask-careeros">
            Ask CareerOS <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardContent className="p-6 flex flex-col items-center text-center">
            <p className="text-sm text-muted-foreground mb-4">Career Readiness Score</p>
            <ScoreRing score={careerScore.latest.overallScore} />
            <div className="mt-4 grid grid-cols-2 gap-2 w-full text-xs">
              <div className="rounded-lg bg-success/10 text-success p-2">
                <div className="font-semibold">Strongest</div>
                {careerScore.latest.strongestArea}
              </div>
              <div className="rounded-lg bg-destructive/10 text-destructive p-2">
                <div className="font-semibold">Weakest</div>
                {careerScore.latest.weakestArea}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Readiness Breakdown</CardTitle>
            <CardDescription>Skills 25% · Projects 20% · Resume 20% · GitHub 15% · Interview 10% · Job Match 10%</CardDescription>
          </CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdownData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricCard icon={FileText} label="Resume Score" value={summary.resumeScore} suffix="/100" isScore emptyHint="Upload a resume" />
        <MetricCard icon={ListChecks} label="ATS Score" value={summary.atsScore} suffix="/100" isScore emptyHint="Upload a resume" />
        <MetricCard icon={Target} label="Skill Match" value={summary.jobMatchScore} suffix="%" isScore emptyHint="Add a job description" />
        <MetricCard icon={Github} label="GitHub Strength" value={summary.githubStrength} suffix="/100" isScore emptyHint="Connect GitHub" />
        <MetricCard icon={MessageSquare} label="Interview Score" value={summary.lastInterviewScore} suffix="/10" isScore emptyHint="Take a mock interview" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Career Readiness Over Time</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {trendData.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                Keep using CareerOS to build up your trend line
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Your Top Priorities</CardTitle>
            <CardDescription>{careerScore.latest.recommendedNextAction}</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3">
              {summary.priorities.map((p, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold">
                    {idx + 1}
                  </span>
                  {p}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="h-8 w-64 bg-secondary rounded" />
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="h-72 bg-secondary rounded-xl lg:col-span-1" />
        <div className="h-72 bg-secondary rounded-xl lg:col-span-2" />
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-24 bg-secondary rounded-xl" />
        ))}
      </div>
    </div>
  );
}
