"use client";

import { useEffect, useState } from "react";
import { Loader2, AlertTriangle, FlaskConical, Plus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Project {
  _id: string;
  title: string;
  problemStatement: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  requiredTechnologies: string[];
  features: string[];
  skillsDemonstrated: string[];
  resumeImpact: string;
  suggestedGithubStructure: string[];
  addedToRoadmap: boolean;
}

const DIFFICULTY_VARIANT: Record<Project["difficulty"], "success" | "warning" | "destructive"> = {
  beginner: "success",
  intermediate: "warning",
  advanced: "destructive",
};

export default function ProjectLabPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addingId, setAddingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/project-lab")
      .then((r) => r.json())
      .then((data) => {
        const seen = new Set<string>();
        const unique = (data.projects ?? []).filter((project: Project) => {
          const key = project.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
          if (!key || seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        setProjects(unique);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleGenerate() {
    setError(null);
    setGenerating(true);
    try {
      const res = await fetch("/api/project-lab/generate", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to generate projects.");
        return;
      }
      setProjects((current) => {
        const seen = new Set(current.map((p) => p.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()));
        const incoming = (data.projects ?? []).filter((p: Project) => {
          const key = p.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
          if (!key || seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        return [...incoming, ...current];
      });
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleAddToRoadmap(project: Project) {
    setAddingId(project._id);
    const res = await fetch("/api/project-lab/add-to-roadmap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId: project._id }),
    });
    if (res.ok) {
      setProjects((current) => current.map((p) => (p._id === project._id ? { ...p, addedToRoadmap: true } : p)));
    }
    setAddingId(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Project Lab</h1>
          <p className="text-muted-foreground text-sm mt-1">
            AI-recommended projects based on your target role and skill gaps.
          </p>
        </div>
        <Button onClick={handleGenerate} disabled={generating}>
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <FlaskConical className="h-4 w-4" />}
          Generate Projects
        </Button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" /> {error}
        </div>
      )}

      {loading ? (
        <div className="h-48 rounded-xl bg-secondary animate-pulse" />
      ) : projects.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            <FlaskConical className="h-10 w-10 mx-auto mb-4" />
            Generate a batch of project recommendations tailored to your goals.
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {projects.map((project) => (
            <Card key={project._id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{project.title}</CardTitle>
                  <Badge variant={DIFFICULTY_VARIANT[project.difficulty]}>{project.difficulty}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">{project.problemStatement}</p>

                <div className="flex flex-wrap gap-2">
                  {project.requiredTechnologies.map((t) => (
                    <Badge key={t} variant="secondary">{t}</Badge>
                  ))}
                </div>

                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-1">KEY FEATURES</p>
                  <ul className="text-sm list-disc list-inside text-muted-foreground space-y-0.5">
                    {project.features.map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                </div>

                <div className="rounded-md bg-primary/5 p-3 text-sm">
                  <p className="text-xs font-semibold text-primary mb-1">RESUME IMPACT</p>
                  {project.resumeImpact}
                </div>

                <Button
                  size="sm"
                  variant={project.addedToRoadmap ? "secondary" : "outline"}
                  className="w-full"
                  disabled={project.addedToRoadmap || addingId === project._id}
                  onClick={() => handleAddToRoadmap(project)}
                >
                  {addingId === project._id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : project.addedToRoadmap ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  {project.addedToRoadmap ? "Added to Roadmap" : "Add to My Roadmap"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
