"use client";

import { useEffect, useState } from "react";
import { Loader2, AlertTriangle, Map, CheckCircle2, Circle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface Phase {
  _id: string;
  phaseNumber: number;
  title: string;
  description: string;
  skills: string[];
  status: "not_started" | "in_progress" | "completed";
  priority: "high" | "medium" | "low";
  projectRecommendation: string;
  estimatedTime: string;
  progress: number;
}

interface RoadmapData {
  _id: string;
  targetRole: string;
  phases: Phase[];
}

const PRIORITY_VARIANT: Record<Phase["priority"], "destructive" | "warning" | "secondary"> = {
  high: "destructive",
  medium: "warning",
  low: "secondary",
};

export default function RoadmapPage() {
  const [roadmap, setRoadmap] = useState<RoadmapData | null>(null);
  const [targetRoleInput, setTargetRoleInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/roadmap")
      .then((r) => r.json())
      .then((data) => setRoadmap(data.roadmap))
      .finally(() => setLoading(false));
  }, []);

  async function handleGenerate() {
    setError(null);
    setGenerating(true);
    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRole: targetRoleInput || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to generate roadmap.");
        return;
      }
      setRoadmap(data.roadmap);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  async function cycleStatus(phase: Phase) {
    if (!roadmap) return;
    const next: Phase["status"] =
      phase.status === "not_started" ? "in_progress" : phase.status === "in_progress" ? "completed" : "not_started";

    // Optimistic update
    setRoadmap({
      ...roadmap,
      phases: roadmap.phases.map((p) => (p._id === phase._id ? { ...p, status: next, progress: next === "completed" ? 100 : next === "in_progress" ? 50 : 0 } : p)),
    });

    const res = await fetch("/api/roadmap/toggle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roadmapId: roadmap._id, phaseId: phase._id, status: next }),
    });
    if (res.ok) {
      const data = await res.json();
      setRoadmap(data.roadmap);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">AI Career Roadmap</h1>
        <p className="text-muted-foreground text-sm mt-1">A personalized, phased plan toward your target role.</p>
      </div>

      <Card>
        <CardContent className="p-6 flex flex-col sm:flex-row gap-3">
          <Input
            placeholder={roadmap?.targetRole ? `Currently: ${roadmap.targetRole}` : "e.g. Data Scientist"}
            value={targetRoleInput}
            onChange={(e) => setTargetRoleInput(e.target.value)}
            className="flex-1"
          />
          <Button onClick={handleGenerate} disabled={generating}>
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Map className="h-4 w-4" />}
            {roadmap ? "Regenerate Roadmap" : "Generate Roadmap"}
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
      ) : roadmap ? (
        <div className="space-y-4">
          {roadmap.phases
            .slice()
            .sort((a, b) => a.phaseNumber - b.phaseNumber)
            .map((phase) => (
              <Card key={phase._id} className={cn(phase.status === "completed" && "opacity-70")}>
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                    <div className="flex items-start gap-3">
                      <button onClick={() => cycleStatus(phase)} className="mt-0.5 shrink-0">
                        {phase.status === "completed" ? (
                          <CheckCircle2 className="h-5 w-5 text-success" />
                        ) : phase.status === "in_progress" ? (
                          <Clock className="h-5 w-5 text-warning" />
                        ) : (
                          <Circle className="h-5 w-5 text-muted-foreground" />
                        )}
                      </button>
                      <div>
                        <p className="font-semibold">
                          Phase {phase.phaseNumber}: {phase.title}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">{phase.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={PRIORITY_VARIANT[phase.priority]}>{phase.priority} priority</Badge>
                      <Badge variant="outline">{phase.estimatedTime}</Badge>
                    </div>
                  </div>
                  <div className="ml-8 space-y-3">
                    <Progress value={phase.progress} />
                    <div className="flex flex-wrap gap-2">
                      {phase.skills.map((s) => (
                        <Badge key={s} variant="secondary">{s}</Badge>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium">Project:</span> {phase.projectRecommendation}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            <Map className="h-10 w-10 mx-auto mb-4" />
            Generate a roadmap to see your phased plan.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
