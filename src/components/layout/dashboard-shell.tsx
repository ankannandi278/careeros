"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { Button } from "@/components/ui/button";

interface DashboardShellProps {
  userName: string;
  isDemo?: boolean;
  children: React.ReactNode;
}

export function DashboardShell({ userName, isDemo, children }: DashboardShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex">
      <Sidebar />

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={() => setMobileNavOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-64 bg-card border-r border-border">
            <div className="flex justify-end p-3">
              <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <Sidebar className="flex w-64 h-[calc(100%-3.5rem)]" />
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0">
        <Topbar userName={userName} isDemo={isDemo} onMenuClick={() => setMobileNavOpen(true)} />
        <main className="p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
