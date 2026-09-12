"use client";

import { useEffect, useState } from "react";
import { Loader2, AlertTriangle, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface SkillGapItem {
  skill: string;
  status: "strong" | "intermediate" | "missing";
  importance: "critical" | "high" | "medium" | "low";
  recommendedLearningOrder: number;
  estimatedDifficulty: "beginner" | "intermediate" | "advanced";
  recommendedProject: string;
  interviewImportance: "critical" | "high" | "medium" | "low";
}

interface SkillGap {
  targetRole: string;
  items: SkillGapItem[];
  summary: string;
}

const STATUS_META: Record<SkillGapItem["status"], { emoji: string; label: string; variant: "success" | "warning" | "destructive" }> = {
  strong: { emoji: "🟢", label: "Strong", variant: "success" },
  intermediate: { emoji: "🟡", label: "Intermediate", variant: "warning" },
  missing: { emoji: "🔴", label: "Missing", variant: "destructive" },
};

export default function SkillGapPage() {
  const [skillGap, setSkillGap] = useState<SkillGap | null>(null);
  const [targetRoleInput, setTargetRoleInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/skill-gap")
      .then((r) => r.json())
      .then((data) => setSkillGap(data.skillGap))
      .finally(() => setLoading(false));
  }, []);

  async function handleGenerate() {
    setError(null);
    setGenerating(true);
    try {
      const res = await fetch("/api/skill-gap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRole: targetRoleInput || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to generate skill gap report.");
        return;
      }
      setSkillGap(data.skillGap);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  const sortedItems = skillGap?.items?.slice().sort((a, b) => a.recommendedLearningOrder - b.recommendedLearningOrder) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Skill Gap Analysis</h1>
        <p className="text-muted-foreground text-sm mt-1">Current Skills → Target Role Requirements</p>
      </div>

      <Card>
        <CardContent className="p-6 flex flex-col sm:flex-row gap-3">
          <Input
            placeholder={skillGap?.targetRole ? `Currently: ${skillGap.targetRole}` : "e.g. Data Scientist"}
            value={targetRoleInput}
            onChange={(e) => setTargetRoleInput(e.target.value)}
            className="flex-1"
          />
          <Button onClick={handleGenerate} disabled={generating}>
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <TrendingUp className="h-4 w-4" />}
            {skillGap ? "Regenerate Report" : "Generate Report"}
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
      ) : skillGap ? (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <p className="text-sm text-muted-foreground">{skillGap.summary}</p>
            </CardContent>
          </Card>

          <div className="grid gap-4">
            {sortedItems.map((item) => {
              const meta = STATUS_META[item.status];
              return (
                <Card key={item.skill}>
                  <CardContent className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <span>{meta.emoji}</span>
                        <p className="font-semibold">{item.skill}</p>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </div>
                      <Badge variant="outline">Learn #{item.recommendedLearningOrder}</Badge>
                    </div>
                    <div className="grid sm:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Importance</p>
                        <p className="font-medium capitalize">{item.importance}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Difficulty</p>
                        <p className="font-medium capitalize">{item.estimatedDifficulty}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Interview Importance</p>
                        <p className="font-medium capitalize">{item.interviewImportance}</p>
                      </div>
                      <div className="sm:col-span-1">
                        <p className="text-xs text-muted-foreground mb-1">Recommended Project</p>
                        <p className="font-medium">{item.recommendedProject}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ) : (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            <TrendingUp className="h-10 w-10 mx-auto mb-4" />
            Generate a report to see your skill gaps for your target role.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
