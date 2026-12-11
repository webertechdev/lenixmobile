"use client";

import {
  ArrowLeftRight,
  CheckCircle,
  CreditCard,
  Database,
  PackageOpen,
  RotateCcw,
  Users,
  Wrench,
  XCircle,
  UserCheck,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";

type StatusFilterCardsProps = {
  counts: Record<string, number>;
  totalCount: number;
  activeStatus: string;
};

type StatusCard = {
  id: string;
  label: string;
  icon: typeof Database;
  iconClass: string;
  backgroundClass: string;
};

const statusCards: StatusCard[] = [
  { id: "open", label: "Open", icon: Database, iconClass: "text-blue-600", backgroundClass: "bg-blue-100 dark:bg-blue-950" },
  { id: "in_progress", label: "In Progress", icon: Wrench, iconClass: "text-yellow-600", backgroundClass: "bg-yellow-100 dark:bg-yellow-950" },
  { id: "waiting_parts", label: "Waiting Parts", icon: Users, iconClass: "text-orange-600", backgroundClass: "bg-orange-100 dark:bg-orange-950" },
  { id: "swapped", label: "Swapped", icon: ArrowLeftRight, iconClass: "text-cyan-600", backgroundClass: "bg-cyan-100 dark:bg-cyan-950" },
  { id: "waiting_swap", label: "Waiting Swap", icon: PackageOpen, iconClass: "text-indigo-600", backgroundClass: "bg-indigo-100 dark:bg-indigo-950" },
  { id: "waiting_payment", label: "Waiting Payment", icon: CreditCard, iconClass: "text-amber-600", backgroundClass: "bg-amber-100 dark:bg-amber-950" },
  { id: "quality_check", label: "Quality Check", icon: CheckCircle, iconClass: "text-purple-600", backgroundClass: "bg-purple-100 dark:bg-purple-950" },
  { id: "completed", label: "Completed", icon: UserCheck, iconClass: "text-green-600", backgroundClass: "bg-green-100 dark:bg-green-950" },
  { id: "returned", label: "Returned", icon: RotateCcw, iconClass: "text-gray-600", backgroundClass: "bg-gray-100 dark:bg-gray-950" },
  { id: "cancelled", label: "Cancelled", icon: XCircle, iconClass: "text-red-600", backgroundClass: "bg-red-100 dark:bg-red-950" },
];

export function StatusFilterCards({ counts, totalCount, activeStatus }: StatusFilterCardsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectStatus = (status: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (status) params.set("status", status);
    else params.delete("status");
    params.set("page", "1");
    router.push(`${pathname}?${params.toString()}`);
  };

  const renderCard = (id: string, label: string, Icon: typeof Database, iconClass: string, backgroundClass: string, count: number) => {
    const isActive = activeStatus === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => selectStatus(id)}
        aria-pressed={isActive}
        className="text-left"
      >
        <Card className={`h-full transition-colors hover:border-primary ${isActive ? "border-2 border-primary ring-2 ring-primary/20" : ""}`}>
          <CardContent className="flex items-center gap-3 py-3">
            <div className={`p-2 rounded-lg ${backgroundClass}`}>
              <Icon className={`h-4 w-4 ${iconClass}`} />
            </div>
            <div>
              <p className="text-xl font-bold">{count}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          </CardContent>
        </Card>
      </button>
    );
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {renderCard("", "All Repairs", Database, "text-slate-600", "bg-slate-100 dark:bg-slate-900", totalCount)}
      {statusCards.map((card) => renderCard(card.id, card.label, card.icon, card.iconClass, card.backgroundClass, counts[card.id] || 0))}
    </div>
  );
}
