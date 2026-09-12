"use client";

import { useEffect, useRef, useState } from "react";
import { Upload, Loader2, AlertTriangle, Sparkles, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn, scoreColor } from "@/lib/utils";

interface Weakness {
  category: string;
  problem: string;
  whyItMatters: string;
  suggestedImprovement: string;
  exampleImprovement: string;
}

interface ImprovedSection {
  sectionTitle: string;
  original: string;
  improved: string;
  changesExplained: string;
}

interface Analysis {
  _id: string;
  overallScore: number;
  atsScore: number;
  technicalSkillsScore: number;
  projectScore: number;
  experienceScore: number;
  educationScore: number;
  keywordScore: number;
  extractedSkills: string[];
  weaknesses: Weakness[];
  missingKeywords: string[];
  formattingIssues: string[];
  improvedVersion?: { improvedSections: ImprovedSection[]; disclaimer: string } | null;
}

const SCORE_FIELDS: Array<{ key: keyof Analysis; label: string }> = [
  { key: "atsScore", label: "ATS Score" },
  { key: "technicalSkillsScore", label: "Technical Skills" },
  { key: "projectScore", label: "Projects" },
  { key: "experienceScore", label: "Experience" },
  { key: "educationScore", label: "Education" },
  { key: "keywordScore", label: "Keywords" },
];

export default function ResumeAnalyzerPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [improving, setImproving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/resume/upload")
      .then((r) => r.json())
      .then((data) => setAnalysis(data.analysis))
      .finally(() => setLoading(false));
  }, []);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);

    const formData = new FormData();
    formData.append("resume", file);

    try {
      const res = await fetch("/api/resume/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Upload failed.");
        return;
      }
      setAnalysis(data.analysis);
    } catch {
      setError("Something went wrong uploading your resume.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleGenerateImproved() {
    if (!analysis) return;
    setImproving(true);
    setError(null);
    try {
      const res = await fetch("/api/resume/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysisId: analysis._id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to generate improved version.");
        return;
      }
      setAnalysis({ ...analysis, improvedVersion: data.improvedVersion });
    } catch {
      setError("Something went wrong generating the improved version.");
    } finally {
      setImproving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Resume Analyzer</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Upload a PDF or DOCX resume for an AI-powered breakdown.
          </p>
        </div>
        <div>
          <input ref={fileInputRef} type="file" accept=".pdf,.docx" className="hidden" onChange={handleFileChange} />
          <Button onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {uploading ? "Analyzing..." : analysis ? "Upload New Resume" : "Upload Resume"}
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" /> {error}
        </div>
      )}

      {loading ? (
        <div className="h-48 rounded-xl bg-secondary animate-pulse" />
      ) : !analysis ? (
        <EmptyState onUploadClick={() => fileInputRef.current?.click()} />
      ) : (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-4 gap-4">
            <Card className="lg:col-span-1">
              <CardContent className="p-6 text-center">
                <p className="text-sm text-muted-foreground mb-2">Overall Resume Score</p>
                <p className={cn("text-5xl font-bold", scoreColor(analysis.overallScore))}>{analysis.overallScore}</p>
                <p className="text-xs text-muted-foreground mt-1">/ 100</p>
              </CardContent>
            </Card>
            <Card className="lg:col-span-3">
              <CardContent className="p-6 grid sm:grid-cols-3 gap-4">
                {SCORE_FIELDS.map((f) => (
                  <div key={f.key}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-muted-foreground">{f.label}</span>
                      <span className="font-medium">{analysis[f.key] as number}</span>
                    </div>
                    <Progress value={analysis[f.key] as number} />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Extracted Skills</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {analysis.extractedSkills.map((s) => (
                <Badge key={s} variant="secondary">{s}</Badge>
              ))}
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Missing Keywords</CardTitle>
                <CardDescription>Consider weaving these in where genuinely true.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {analysis.missingKeywords.length > 0 ? (
                  analysis.missingKeywords.map((k) => <Badge key={k} variant="destructive">{k}</Badge>)
                ) : (
                  <p className="text-sm text-muted-foreground">None flagged.</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Formatting Issues</CardTitle>
              </CardHeader>
              <CardContent>
                {analysis.formattingIssues.length > 0 ? (
                  <ul className="space-y-1 text-sm text-muted-foreground list-disc list-inside">
                    {analysis.formattingIssues.map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">No formatting issues detected.</p>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Weaknesses & Suggested Improvements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {analysis.weaknesses.map((w, i) => (
                <div key={i} className="rounded-lg border border-border p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline">{w.category}</Badge>
                  </div>
                  <p className="font-medium text-sm mb-1">{w.problem}</p>
                  <p className="text-sm text-muted-foreground mb-3">{w.whyItMatters}</p>
                  <div className="grid sm:grid-cols-2 gap-3 text-sm">
                    <div className="rounded-md bg-secondary/60 p-3">
                      <p className="text-xs font-semibold text-muted-foreground mb-1">SUGGESTED IMPROVEMENT</p>
                      {w.suggestedImprovement}
                    </div>
                    <div className="rounded-md bg-primary/5 p-3">
                      <p className="text-xs font-semibold text-primary mb-1">EXAMPLE</p>
                      {w.exampleImprovement}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Improved Version</CardTitle>
                <CardDescription>AI-rewritten sections using only what&apos;s in your resume.</CardDescription>
              </div>
              <Button onClick={handleGenerateImproved} disabled={improving} size="sm">
                {improving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Generate Improved Version
              </Button>
            </CardHeader>
            {analysis.improvedVersion && (
              <CardContent className="space-y-4">
                {analysis.improvedVersion.improvedSections.map((s, i) => (
                  <div key={i} className="rounded-lg border border-border p-4">
                    <p className="font-medium text-sm mb-2">{s.sectionTitle}</p>
                    <div className="grid sm:grid-cols-2 gap-3 text-sm mb-2">
                      <div className="rounded-md bg-secondary/60 p-3">
                        <p className="text-xs font-semibold text-muted-foreground mb-1">ORIGINAL</p>
                        {s.original}
                      </div>
                      <div className="rounded-md bg-success/10 p-3">
                        <p className="text-xs font-semibold text-success mb-1">IMPROVED</p>
                        {s.improved}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{s.changesExplained}</p>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground italic">{analysis.improvedVersion.disclaimer}</p>
              </CardContent>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

function EmptyState({ onUploadClick }: { onUploadClick: () => void }) {
  return (
    <Card>
      <CardContent className="py-16 text-center">
        <FileText className="h-10 w-10 mx-auto text-muted-foreground mb-4" />
        <p className="font-medium mb-1">No resume analyzed yet</p>
        <p className="text-sm text-muted-foreground mb-6">Upload a PDF or DOCX to get your first score.</p>
        <Button onClick={onUploadClick}>
          <Upload className="h-4 w-4" /> Upload Resume
        </Button>
      </CardContent>
    </Card>
  );
}
