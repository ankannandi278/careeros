"use client";

import { useEffect, useState } from "react";
import { Loader2, Save, X, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ProfileData {
  name: string;
  email: string;
  education: string;
  targetJobRole: string;
  experienceLevel: "student" | "entry" | "mid" | "senior";
  skills: string[];
  preferredIndustry: string;
  preferredLocation: string;
  githubUsername: string;
  linkedinUrl: string;
  portfolioUrl: string;
}

const EXPERIENCE_LEVELS: ProfileData["experienceLevel"][] = ["student", "entry", "mid", "senior"];

export default function ProfilePage() {
  const [data, setData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [newSkill, setNewSkill] = useState("");

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((res) =>
        setData({
          name: res.user?.name ?? "",
          email: res.user?.email ?? "",
          education: res.profile?.education ?? "",
          targetJobRole: res.profile?.targetJobRole ?? "",
          experienceLevel: res.profile?.experienceLevel ?? "student",
          skills: res.profile?.skills ?? [],
          preferredIndustry: res.profile?.preferredIndustry ?? "",
          preferredLocation: res.profile?.preferredLocation ?? "",
          githubUsername: res.profile?.githubUsername ?? "",
          linkedinUrl: res.profile?.linkedinUrl ?? "",
          portfolioUrl: res.profile?.portfolioUrl ?? "",
        })
      )
      .finally(() => setLoading(false));
  }, []);

  function update<K extends keyof ProfileData>(key: K, value: ProfileData[K]) {
    setData((prev) => (prev ? { ...prev, [key]: value } : prev));
    setSaved(false);
  }

  function addSkill() {
    if (!newSkill.trim() || !data) return;
    if (!data.skills.includes(newSkill.trim())) {
      update("skills", [...data.skills, newSkill.trim()]);
    }
    setNewSkill("");
  }

  function removeSkill(skill: string) {
    if (!data) return;
    update("skills", data.skills.filter((s) => s !== skill));
  }

  async function handleSave() {
    if (!data) return;
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          education: data.education,
          targetJobRole: data.targetJobRole,
          experienceLevel: data.experienceLevel,
          skills: data.skills,
          preferredIndustry: data.preferredIndustry,
          preferredLocation: data.preferredLocation,
          githubUsername: data.githubUsername,
          linkedinUrl: data.linkedinUrl,
          portfolioUrl: data.portfolioUrl,
        }),
      });
      if (res.ok) setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  if (loading || !data) return <div className="h-96 rounded-xl bg-secondary animate-pulse" />;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Profile</h1>
          <p className="text-muted-foreground text-sm mt-1">This data powers your AI analysis across CareerOS.</p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saved ? "Saved" : "Save Changes"}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Basic Info</CardTitle>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-4">
          <Field label="Full Name">
            <Input value={data.name} onChange={(e) => update("name", e.target.value)} />
          </Field>
          <Field label="Email">
            <Input value={data.email} disabled />
          </Field>
          <Field label="Education">
            <Input value={data.education} onChange={(e) => update("education", e.target.value)} placeholder="B.S. Computer Science, XYZ University" />
          </Field>
          <Field label="Experience Level">
            <div className="flex gap-2 flex-wrap">
              {EXPERIENCE_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => update("experienceLevel", lvl)}
                  className={`px-3 py-1.5 rounded-full text-sm border capitalize transition-colors ${
                    data.experienceLevel === lvl ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-accent"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Career Preferences</CardTitle>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-4">
          <Field label="Target Job Role">
            <Input value={data.targetJobRole} onChange={(e) => update("targetJobRole", e.target.value)} placeholder="e.g. Data Scientist" />
          </Field>
          <Field label="Preferred Industry">
            <Input value={data.preferredIndustry} onChange={(e) => update("preferredIndustry", e.target.value)} placeholder="e.g. Fintech" />
          </Field>
          <Field label="Preferred Location">
            <Input value={data.preferredLocation} onChange={(e) => update("preferredLocation", e.target.value)} placeholder="e.g. Remote, Bangalore" />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Skills</CardTitle>
          <CardDescription>Used for Job Match, Skill Gap, and Roadmap generation.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {data.skills.map((s) => (
              <Badge key={s} variant="secondary" className="gap-1">
                {s}
                <button onClick={() => removeSkill(s)}><X className="h-3 w-3" /></button>
              </Badge>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="Add a skill..."
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addSkill()}
            />
            <Button variant="outline" onClick={addSkill}><Plus className="h-4 w-4" /></Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Links</CardTitle>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-3 gap-4">
          <Field label="GitHub Username">
            <Input value={data.githubUsername} onChange={(e) => update("githubUsername", e.target.value)} placeholder="octocat" />
          </Field>
          <Field label="LinkedIn URL">
            <Input value={data.linkedinUrl} onChange={(e) => update("linkedinUrl", e.target.value)} placeholder="https://linkedin.com/in/..." />
          </Field>
          <Field label="Portfolio URL">
            <Input value={data.portfolioUrl} onChange={(e) => update("portfolioUrl", e.target.value)} placeholder="https://..." />
          </Field>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
