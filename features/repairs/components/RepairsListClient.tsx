"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Wrench } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { TablePagination } from "@/components/common/TablePagination";
import { SearchInput } from "@/components/common/SearchInput";
import { RepairActions } from "./RepairActions";
import { AssignTechnicianButton } from "./AssignTechnicianButton";

interface RepairsListClientProps {
  repairs: any[];
  technicians: any[];
  searchQuery: string;
  status: string;
  totalItems: number;
  page: number;
  pageSize: number;
  canDelete: boolean;
}

export function RepairsListClient({ repairs, technicians, searchQuery, status, totalItems, page, pageSize, canDelete }: RepairsListClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [isNavigating, setIsNavigating] = useState(false);
  const handleNavigationStart = useCallback(() => setIsNavigating(true), []);

  useEffect(() => {
    setIsNavigating(false);
  }, [page, pageSize, searchQuery, status]);

  const updateStatus = (nextStatus: string) => {
    handleNavigationStart();
    const params = new URLSearchParams(searchParams.toString());
    if (nextStatus) params.set("status", nextStatus);
    else params.delete("status");
    params.set("page", "1");
    router.push(`${pathname}?${params.toString()}`);
  };

  const repairHref = (id: number) => {
    const query = searchParams.toString();
    return `/repairs/${id}${query ? `?${query}` : ""}`;
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      open: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
      in_progress: "bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300",
      waiting_parts: "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
      swapped: "bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300",
      waiting_swap: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
      waiting_payment: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
      quality_check: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
      completed: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
      returned: "bg-gray-100 text-gray-700 dark:bg-gray-950 dark:text-gray-300",
      cancelled: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
    };
    return variants[status] || "bg-gray-100 text-gray-700";
  };

  const getRoleLabel = (role?: string | null) => role === "team_lead" ? "Team Lead" : role === "viewer" ? "Viewer" : role === "admin" ? "Admin" : "Technician";

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex-1">
            <CardTitle>Repairs ({totalItems})</CardTitle>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
            <SearchInput value={searchQuery} placeholder="Search repairs, customers, devices..." onSearchStart={handleNavigationStart} />
            <select value={status} disabled={isNavigating} onChange={(event) => updateStatus(event.target.value)} aria-label="Filter repairs by status" className="h-9 rounded-md border border-input bg-background px-3 text-sm disabled:cursor-wait disabled:opacity-60">
              <option value="">All statuses</option>
              <option value="open">Open</option><option value="in_progress">In Progress</option><option value="waiting_parts">Waiting Parts</option>
              <option value="swapped">Swapped</option><option value="waiting_swap">Waiting Swap</option><option value="waiting_payment">Waiting Payment</option>
              <option value="quality_check">Quality Check</option><option value="completed">Completed</option><option value="returned">Returned</option><option value="cancelled">Cancelled</option>
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="relative overflow-x-auto" aria-busy={isNavigating}>
            {isNavigating && (
              <div className="absolute inset-0 z-10 flex min-h-[360px] flex-col items-center gap-4 bg-background/80 px-4 pt-8 backdrop-blur-[1px]">
                <div className="flex items-center gap-2 rounded-md border bg-background px-4 py-3 text-sm font-medium shadow-sm">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  Loading repairs...
                </div>
                <div className="w-full max-w-5xl space-y-3 opacity-70" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="grid grid-cols-5 gap-3">
                      <div className="h-8 animate-pulse rounded bg-muted" />
                      <div className="h-8 animate-pulse rounded bg-muted" />
                      <div className="h-8 animate-pulse rounded bg-muted" />
                      <div className="h-8 animate-pulse rounded bg-muted" />
                      <div className="h-8 animate-pulse rounded bg-muted" />
                    </div>
                  ))}
                </div>
              </div>
            )}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Repair #</TableHead>
                  <TableHead>View</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Model</TableHead>
                  <TableHead>IMEI</TableHead>
                  <TableHead>Assigned</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Given Out</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {repairs.length > 0 ? (
                  repairs.map((row: any) => (
                    <TableRow key={row.repair.id}>
                      <TableCell className="text-xs whitespace-nowrap">
                        {new Date(row.repair.dateReceived).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="font-medium">{row.repair.repairNumber}</TableCell>
                      <TableCell>
                        <Link href={repairHref(row.repair.id)}>
                          <Button variant="outline" size="sm">View</Button>
                        </Link>
                      </TableCell>
                      <TableCell>{row.customerName || "N/A"}</TableCell>
                      <TableCell>{row.repair.deviceModel}</TableCell>
                      <TableCell className="text-xs font-mono">{row.repair.imei}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {row.technicianName ? (
                            <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                              {row.technicianName} · {getRoleLabel(row.technicianRole)}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">Unassigned</span>
                          )}
                          <AssignTechnicianButton
                            repairId={row.repair.id}
                            technicians={technicians}
                            currentTechnicianId={row.repair.technicianId}
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[10px] px-1 ${getStatusBadge(row.repair.status)}`}>
                          {row.repair.status.toUpperCase().replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={row.repair.givenOut ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-700"}>
                          {row.repair.givenOut ? "Yes" : "No"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end items-center gap-1">
                          <Link href={repairHref(row.repair.id)}>
                            <Button variant="ghost" size="sm">
                              View
                            </Button>
                          </Link>
                          <RepairActions repairId={row.repair.id} repairNumber={row.repair.repairNumber} canDelete={canDelete} />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                      <Wrench className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      No repairs found. Try adjusting your search.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <TablePagination
            page={page}
            pageSize={pageSize}
            totalItems={totalItems}
            onNavigationStart={handleNavigationStart}
          />
        </CardContent>
      </Card>
    </div>
  );
}
