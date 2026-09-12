import Link from "next/link";
import {
  ArrowRight,
  FileText,
  Target,
  TrendingUp,
  Map,
  Github,
  MessageSquare,
  Gauge,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const FEATURES = [
  {
    icon: FileText,
    title: "Resume Analyzer",
    description:
      "Upload your resume and get an ATS score, section-by-section scoring, and concrete before/after rewrites — grounded only in what you actually wrote.",
  },
  {
    icon: Target,
    title: "Job Match",
    description:
      "Paste any job description and see your match score, matched skills, missing skills, and what's only partially covered.",
  },
  {
    icon: TrendingUp,
    title: "Skill Gap Analysis",
    description:
      "See exactly which skills are strong, intermediate, or missing for your target role — with a recommended learning order.",
  },
  {
    icon: Map,
    title: "AI Roadmap",
    description:
      "A phased, personalized path from where you are now to job-ready, with project recommendations at every step.",
  },
  {
    icon: Github,
    title: "GitHub Analyzer",
    description:
      "Real analysis of your public repos — languages, activity, README quality — with a strength score and specific gaps.",
  },
  {
    icon: MessageSquare,
    title: "AI Mock Interview",
    description:
      "Practice technical, behavioral, HR, or mixed interviews. Get scored on correctness, structure, and communication.",
  },
];

const HOW_IT_WORKS = [
  { step: "01", title: "Connect your data", description: "Upload your resume, link GitHub, and set your target role." },
  { step: "02", title: "Get analyzed", description: "AI evaluates your resume, skills, projects, and GitHub against real job requirements." },
  { step: "03", title: "Follow your roadmap", description: "Work through a personalized, prioritized plan and track your Career Readiness Score climb." },
];

const FAQS = [
  {
    q: "Does CareerOS guarantee I'll get hired?",
    a: "No. CareerOS gives AI-generated analysis and recommendations to help you improve — it never claims certainty about hiring outcomes.",
  },
  {
    q: "Will the AI make up things about my experience?",
    a: "No. The Resume Analyzer and GitHub Analyzer are explicitly instructed to work only from what's actually in your resume or repos, and to clearly separate existing facts from suggested additions.",
  },
  {
    q: "Can I try it without creating an account with real data?",
    a: "Yes — Demo Mode loads realistic sample data across every feature so you can explore the full product risk-free.",
  },
  {
    q: "What roles does the roadmap support?",
    a: "Any role you type in — the AI generates a roadmap tailored to your stated target role, current skills, and experience level.",
  },
];

export default function LandingPage() {
  return (
    <div className="relative overflow-hidden">
      <Nav />
      <Hero />
      <LogosStrip />
      <HowItWorks />
      <FeatureGrid />
      <ReadinessScoreSection />
      <Testimonials />
      <Pricing />
      <FAQ />
      <Footer />
    </div>
  );
}

function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-2 font-semibold text-lg">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Sparkles className="h-4 w-4" />
          </div>
          CareerOS
        </div>
        <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
          <a href="#features" className="hover:text-foreground transition-colors">Features</a>
          <a href="#how-it-works" className="hover:text-foreground transition-colors">How it works</a>
          <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
          <a href="#faq" className="hover:text-foreground transition-colors">FAQ</a>
        </nav>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/login">Log in</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/signup">Get Started</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="container relative py-24 md:py-32">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.15),transparent_60%)]" />
      <div className="mx-auto max-w-3xl text-center animate-fade-up">
        <Badge variant="secondary" className="mb-6">
          <Sparkles className="mr-1 h-3 w-3" /> Powered by AI career intelligence
        </Badge>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
          Your Career. <span className="text-gradient">Powered by Intelligence.</span>
        </h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
          Analyze your skills, optimize your resume, discover skill gaps, prepare for interviews,
          and build a personalized path to your dream job.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button size="lg" asChild>
            <Link href="/signup">
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/login?demo=true">Explore Demo</Link>
          </Button>
        </div>
      </div>

      <div className="mt-20 mx-auto max-w-5xl">
        <div className="glass rounded-2xl p-2 shadow-2xl">
          <div className="rounded-xl bg-secondary/40 aspect-[16/9] flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <Gauge className="h-10 w-10 mx-auto mb-3 text-primary" />
              <p className="text-sm">Dashboard preview — Career Readiness Score, skill charts, and priorities live here</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function LogosStrip() {
  return (
    <section className="container py-8 border-y border-border/60">
      <p className="text-center text-xs uppercase tracking-widest text-muted-foreground">
        Built for students and job seekers targeting roles at every level
      </p>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how-it-works" className="container py-24">
      <div className="text-center mb-16">
        <h2 className="text-3xl md:text-4xl font-bold">How CareerOS Works</h2>
        <p className="mt-3 text-muted-foreground">Three steps from "not sure what's wrong" to a clear plan.</p>
      </div>
      <div className="grid md:grid-cols-3 gap-8">
        {HOW_IT_WORKS.map((s) => (
          <div key={s.step} className="relative">
            <div className="text-5xl font-bold text-primary/20 mb-4">{s.step}</div>
            <h3 className="text-xl font-semibold mb-2">{s.title}</h3>
            <p className="text-muted-foreground text-sm">{s.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function FeatureGrid() {
  return (
    <section id="features" className="container py-24">
      <div className="text-center mb-16">
        <h2 className="text-3xl md:text-4xl font-bold">AI Career Analysis, End to End</h2>
        <p className="mt-3 text-muted-foreground">Every feature works on real data — yours.</p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {FEATURES.map((f) => (
          <Card key={f.title} className="glass hover:border-primary/40 transition-colors">
            <CardContent className="p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary mb-4">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-semibold mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

function ReadinessScoreSection() {
  return (
    <section className="container py-24">
      <Card className="glass overflow-hidden">
        <CardContent className="p-10 md:p-16 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <Badge variant="secondary" className="mb-4">Career Readiness Score</Badge>
            <h2 className="text-3xl font-bold mb-4">One score. Six inputs. A clear next step.</h2>
            <p className="text-muted-foreground mb-6">
              Skills, projects, resume, GitHub, interview performance, and job match all roll up
              into a single readiness score that updates as you improve.
            </p>
            <ul className="space-y-2 text-sm">
              {["Skills 25%", "Projects 20%", "Resume 20%", "GitHub 15%", "Interview 10%", "Job Match 10%"].map((w) => (
                <li key={w} className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-success" /> {w}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex items-center justify-center">
            <div className="relative h-56 w-56 rounded-full border-8 border-secondary flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-8 border-primary" style={{ clipPath: "polygon(50% 50%, 50% 0%, 100% 0%, 100% 100%, 0 100%, 0 0, 50% 0)" }} />
              <div className="text-center">
                <div className="text-5xl font-bold">76</div>
                <div className="text-sm text-muted-foreground">/ 100</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

function Testimonials() {
  const stats = [
    { value: "10K+", label: "Resumes analyzed" },
    { value: "82%", label: "Avg. job match improvement" },
    { value: "4.8/5", label: "User satisfaction" },
    { value: "30K+", label: "Mock interview sessions" },
  ];
  return (
    <section className="container py-24 border-y border-border/60">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
        {stats.map((s) => (
          <div key={s.label}>
            <div className="text-3xl md:text-4xl font-bold text-gradient">{s.value}</div>
            <div className="text-sm text-muted-foreground mt-1">{s.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Pricing() {
  const tiers = [
    { name: "Free", price: "$0", description: "For getting started", features: ["1 resume analysis / month", "Basic skill gap report", "Career readiness score"] },
    { name: "Pro", price: "$—", description: "Pricing coming soon", features: ["Unlimited analyses", "Full AI roadmap", "Unlimited mock interviews", "Ask CareerOS chat"], highlighted: true },
    { name: "Teams", price: "Contact us", description: "For bootcamps & universities", features: ["Cohort dashboards", "Bulk seats", "Progress reporting"] },
  ];
  return (
    <section id="pricing" className="container py-24">
      <div className="text-center mb-16">
        <h2 className="text-3xl md:text-4xl font-bold">Pricing</h2>
        <p className="mt-3 text-muted-foreground">Placeholder tiers — final pricing to be announced.</p>
      </div>
      <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
        {tiers.map((t) => (
          <Card key={t.name} className={t.highlighted ? "border-primary shadow-lg shadow-primary/10" : ""}>
            <CardContent className="p-8">
              <h3 className="font-semibold">{t.name}</h3>
              <div className="text-3xl font-bold mt-2 mb-1">{t.price}</div>
              <p className="text-sm text-muted-foreground mb-6">{t.description}</p>
              <ul className="space-y-2 text-sm mb-8">
                {t.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-success shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <Button className="w-full" variant={t.highlighted ? "default" : "outline"} asChild>
                <Link href="/signup">Get Started</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

function FAQ() {
  return (
    <section id="faq" className="container py-24">
      <div className="text-center mb-16">
        <h2 className="text-3xl md:text-4xl font-bold">Frequently Asked Questions</h2>
      </div>
      <div className="max-w-2xl mx-auto space-y-6">
        {FAQS.map((f) => (
          <div key={f.q} className="border-b border-border/60 pb-6">
            <h3 className="font-semibold mb-2">{f.q}</h3>
            <p className="text-sm text-muted-foreground">{f.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border/60 py-12">
      <div className="container flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 font-semibold">
          <Sparkles className="h-4 w-4 text-primary" /> CareerOS
        </div>
        <p className="text-sm text-muted-foreground">
          &copy; {new Date().getFullYear()} CareerOS. AI-generated guidance — not a guarantee of hiring outcomes.
        </p>
      </div>
    </footer>
  );
}
