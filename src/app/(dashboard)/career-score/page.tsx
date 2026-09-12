"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Loader2 } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScoreRing } from "@/components/dashboard/score-ring";
import { format } from "date-fns";

interface CareerScoreData {
  latest: {
    overallScore: number;
    breakdown: Record<string, number>;
    strongestArea: string;
    weakestArea: string;
    biggestOpportunity: string;
    recommendedNextAction: string;
  };
  history: Array<{ overallScore: number; createdAt: string }>;
}

const WEIGHT_LABELS: Record<string, string> = {
  skills: "Skills (25%)",
  projects: "Projects (20%)",
  resume: "Resume (20%)",
  github: "GitHub (15%)",
  interview: "Interview (10%)",
  jobMatch: "Job Match (10%)",
};

export default function CareerScorePage() {
  const [data, setData] = useState<CareerScoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [recomputing, setRecomputing] = useState(false);

  function load() {
    setLoading(true);
    fetch("/api/career-score")
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleRecompute() {
    setRecomputing(true);
    await fetch("/api/career-score", { method: "POST" });
    load();
    setRecomputing(false);
  }

  if (loading || !data) return <div className="h-96 rounded-xl bg-secondary animate-pulse" />;

  const trendData = data.history.map((h) => ({
    date: format(new Date(h.createdAt), "MMM d"),
    score: h.overallScore,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Career Readiness Score</h1>
          <p className="text-muted-foreground text-sm mt-1">Updates as you complete roadmap tasks, improve your resume, add projects, and more.</p>
        </div>
        <Button onClick={handleRecompute} disabled={recomputing} variant="outline">
          {recomputing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Recalculate
        </Button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardContent className="p-6 flex flex-col items-center">
            <ScoreRing score={data.latest.overallScore} size={200} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Breakdown by Weight</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(data.latest.breakdown).map(([key, value]) => (
              <div key={key}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-muted-foreground">{WEIGHT_LABELS[key] ?? key}</span>
                  <span className="font-medium">{value}</span>
                </div>
                <Progress value={value} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground mb-1">Strongest Area</p>
            <p className="font-semibold text-success">{data.latest.strongestArea}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground mb-1">Weakest Area</p>
            <p className="font-semibold text-destructive">{data.latest.weakestArea}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground mb-1">Biggest Opportunity</p>
            <p className="font-semibold">{data.latest.biggestOpportunity}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recommended Next Action</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{data.latest.recommendedNextAction}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Score Over Time</CardTitle>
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
              Keep using CareerOS to build your trend line.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
