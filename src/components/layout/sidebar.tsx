"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Target,
  TrendingUp,
  Map,
  Github,
  FlaskConical,
  MessageSquare,
  Gauge,
  MessagesSquare,
  User,
  Settings,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/resume-analyzer", label: "Resume Analyzer", icon: FileText },
  { href: "/job-match", label: "Job Match", icon: Target },
  { href: "/skill-gap", label: "Skill Gap", icon: TrendingUp },
  { href: "/roadmap", label: "Career Roadmap", icon: Map },
  { href: "/github-analyzer", label: "GitHub Analyzer", icon: Github },
  { href: "/project-lab", label: "Project Lab", icon: FlaskConical },
  { href: "/mock-interview", label: "Mock Interview", icon: MessageSquare },
  { href: "/career-score", label: "Career Score", icon: Gauge },
  { href: "/ask-careeros", label: "Ask CareerOS", icon: MessagesSquare },
];

const BOTTOM_ITEMS = [
  { href: "/profile", label: "Profile", icon: User },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar({ className = "hidden lg:flex w-64 shrink-0 h-screen sticky top-0" }: { className?: string }) {
  const pathname = usePathname();

  return (
    <aside className={cn("flex-col border-r border-border/60 bg-card/40", className)}>
      <div className="flex items-center gap-2 px-6 h-16 border-b border-border/60 font-semibold">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Sparkles className="h-4 w-4" />
        </div>
        CareerOS
      </div>
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname?.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-border/60 py-4 px-3 space-y-1">
        {BOTTOM_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
