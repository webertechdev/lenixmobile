"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ChevronLeft, ChevronRight, Search, Wrench } from "lucide-react";

type AssignedRepairRow = {
  repair: any;
  customerName?: string | null;
};

const statuses = [
  ["", "All statuses"],
  ["open", "Open"],
  ["in_progress", "In Progress"],
  ["waiting_parts", "Waiting Parts"],
  ["swapped", "Swapped"],
  ["waiting_swap", "Waiting Swap"],
  ["waiting_payment", "Waiting Payment"],
  ["quality_check", "Quality Check"],
  ["completed", "Completed"],
  ["returned", "Returned"],
  ["cancelled", "Cancelled"],
];

function label(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function statusClass(status: string) {
  const classes: Record<string, string> = {
    open: "bg-blue-100 text-blue-700",
    in_progress: "bg-yellow-100 text-yellow-700",
    waiting_parts: "bg-orange-100 text-orange-700",
    swapped: "bg-cyan-100 text-cyan-700",
    waiting_swap: "bg-indigo-100 text-indigo-700",
    waiting_payment: "bg-amber-100 text-amber-700",
    quality_check: "bg-purple-100 text-purple-700",
    completed: "bg-green-100 text-green-700",
    returned: "bg-gray-100 text-gray-700",
    cancelled: "bg-red-100 text-red-700",
  };
  return classes[status] || "bg-gray-100 text-gray-700";
}

export function TechnicianAssignedRepairs({ assignedRepairs }: { assignedRepairs: AssignedRepairRow[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [customerType, setCustomerType] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [customDate, setCustomDate] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const filteredRepairs = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return [...assignedRepairs]
      .filter(({ repair, customerName }) => {
        const matchesQuery = !normalizedQuery || [
          repair.repairNumber,
          repair.imei,
          repair.phoneNumber,
          repair.deviceModel,
          repair.complaint,
          repair.aftersalesHandler,
          customerName,
        ].some((value) => String(value || "").toLowerCase().includes(normalizedQuery));
        const matchesStatus = !status || repair.status === status;
        const matchesType = !customerType || (repair.customerType || "unmarked") === customerType;
        const receivedDate = new Date(repair.dateReceived || repair.createdAt);
        const today = new Date();
        const receivedDay = new Date(receivedDate.getFullYear(), receivedDate.getMonth(), receivedDate.getDate()).getTime();
        const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
        const matchesDate = dateFilter === "all"
          || (dateFilter === "today" && receivedDay === todayDay)
          || (dateFilter === "yesterday" && receivedDay === todayDay - 86400000)
          || (dateFilter === "last7" && receivedDay >= todayDay - 6 * 86400000 && receivedDay <= todayDay)
          || (dateFilter === "custom" && customDate === `${receivedDate.getFullYear()}-${String(receivedDate.getMonth() + 1).padStart(2, "0")}-${String(receivedDate.getDate()).padStart(2, "0")}`);
        return matchesQuery && matchesStatus && matchesType && matchesDate;
      })
      .sort((a, b) => {
        const priority = (row: AssignedRepairRow) => row.repair.customerType === "walk_in" ? 0 : row.repair.customerType === "parcel" ? 1 : 2;
        const priorityDifference = priority(a) - priority(b);
        if (priorityDifference !== 0) return priorityDifference;
        return new Date(b.repair.createdAt || b.repair.dateReceived).getTime() - new Date(a.repair.createdAt || a.repair.dateReceived).getTime();
      });
  }, [assignedRepairs, customerType, customDate, dateFilter, query, status]);

  const totalPages = Math.max(1, Math.ceil(filteredRepairs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleRepairs = filteredRepairs.slice((safePage - 1) * pageSize, safePage * pageSize);

  const updateFilter = (setter: (value: string) => void, value: string) => {
    setter(value);
    setPage(1);
  };

  const setDateFilterAndReset = (value: string) => {
    setDateFilter(value);
    setPage(1);
  };

  return (
    <Card>
      <CardHeader className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2">
            <Wrench className="h-5 w-5" />
            My Assigned Repairs ({filteredRepairs.length})
          </CardTitle>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-amber-500" /> Walk-in repairs are prioritized
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input value={query} onChange={(event) => updateFilter(setQuery, event.target.value)} placeholder="Search your repairs, IMEI, customer..." className="pl-9" />
          </div>
          <select value={status} onChange={(event) => updateFilter(setStatus, event.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm" aria-label="Filter assigned repairs by status">
            {statuses.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
          <select value={customerType} onChange={(event) => updateFilter(setCustomerType, event.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm" aria-label="Filter assigned repairs by customer type">
            <option value="">All customer types</option>
            <option value="unmarked">Not marked</option>
            <option value="walk_in">Walk-in</option>
            <option value="parcel">Parcel</option>
          </select>
          <select value={dateFilter} onChange={(event) => setDateFilterAndReset(event.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm" aria-label="Filter assigned repairs by date">
            <option value="all">All dates</option>
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="last7">Last 7 days</option>
            <option value="custom">Choose date</option>
          </select>
          {dateFilter === "custom" && <Input type="date" value={customDate} onChange={(event) => updateFilter(setCustomDate, event.target.value)} aria-label="Choose repair date" />}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {visibleRepairs.length > 0 ? (
          <div className="space-y-3">
            {visibleRepairs.map(({ repair, customerName }) => (
              <div key={repair.id} className="rounded-lg border p-3 transition-colors hover:bg-muted/40">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/repairs/${repair.id}`} className="font-semibold hover:underline">{repair.repairNumber}</Link>
                      <Badge variant="outline" className={repair.customerType === "walk_in" ? "border-amber-300 bg-amber-50 text-amber-700" : repair.customerType === "parcel" ? "border-indigo-300 bg-indigo-50 text-indigo-700" : ""}>
                        {repair.customerType === "walk_in" ? "Walk-in · Urgent" : repair.customerType === "parcel" ? "Parcel" : "Not marked"}
                      </Badge>
                      <Badge variant="outline" className={statusClass(repair.status)}>{label(repair.status)}</Badge>
                    </div>
                    <p className="text-sm font-medium">{customerName || "Customer not recorded"} · {repair.deviceModel}</p>
                    <p className="text-xs text-muted-foreground">IMEI: {repair.imei} · Phone: {repair.phoneNumber}</p>
                    <p className="text-xs text-muted-foreground">Handler: {repair.aftersalesHandler || "Not recorded"} · Received: {new Date(repair.dateReceived).toLocaleDateString()}</p>
                  </div>
                  <Link href={`/repairs/${repair.id}`}>
                    <Button variant="outline" size="sm">Open repair</Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-sm text-muted-foreground">
            <Wrench className="mx-auto mb-2 h-8 w-8 opacity-30" />
            No assigned repairs match the selected filters.
          </div>
        )}
        <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-muted-foreground">Showing {visibleRepairs.length} of {filteredRepairs.length} · 5 per page</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={safePage <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><ChevronLeft className="mr-1 h-4 w-4" />Previous</Button>
            <span className="min-w-[90px] text-center text-sm text-muted-foreground">Page {safePage} of {totalPages}</span>
            <Button variant="outline" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}>Next<ChevronRight className="ml-1 h-4 w-4" /></Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
