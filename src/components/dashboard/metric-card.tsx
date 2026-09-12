import { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn, scoreColor } from "@/lib/utils";

interface MetricCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number | null;
  suffix?: string;
  isScore?: boolean;
  emptyHint?: string;
}

export function MetricCard({ icon: Icon, label, value, suffix, isScore, emptyHint }: MetricCardProps) {
  const isEmpty = value === null || value === undefined;
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="h-4 w-4" />
          </div>
        </div>
        <p className="text-sm text-muted-foreground">{label}</p>
        {isEmpty ? (
          <p className="text-xs text-muted-foreground mt-1">{emptyHint ?? "Not yet analyzed"}</p>
        ) : (
          <p className={cn("text-2xl font-bold mt-1", isScore ? scoreColor(Number(value)) : "")}>
            {value}
            {suffix}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
