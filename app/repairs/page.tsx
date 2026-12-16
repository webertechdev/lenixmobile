export const dynamic = 'force-dynamic';

import { ExcelExportDateRange } from '@/components/common/ExcelExportDateRange';
import { db } from '@/lib/db';
import {
  repairs,
  customers,
  technicians,
  repairServices,
} from '@/drizzle/schema';
import { and, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Plus, Database, UserCheck, Users, Wrench, CheckCircle, RotateCcw, XCircle, CreditCard, ArrowLeftRight, PackageOpen } from 'lucide-react';
import Link from 'next/link';
import { CSVImporter } from '@/features/repairs/components/CSVImporter';
import { RepairsListClient } from '@/features/repairs/components/RepairsListClient';
import { StatusFilterCards } from '@/app/repairs/components/StatusFilterCards';
import { RefreshButton } from '@/components/common/RefreshButton';
import { ExcelExportButton } from '@/components/common/ExcelExportButton';
import { getCurrentDbUser } from '@/lib/auth/permissions';

export default async function RepairsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; pageSize?: string; q?: string; status?: string }>;
}) {
  let allRepairs: any[] = [];
  let error: string | null = null;
  let allTechnicians: any[] = [];
  let assignableTechnicians: any[] = [];
  let totalItems = 0;
  let allStatusTotal = 0;
  let statusCounts: Record<string, number> = {};
  const params = await searchParams;
  const { dbUser } = await getCurrentDbUser();
  const canDelete = dbUser?.role === 'admin';
  const pageSizeOptions = [5, 50, 100];
  const requestedPageSize = Number(params.pageSize);
  const pageSize = pageSizeOptions.includes(requestedPageSize) ? requestedPageSize : 5;
  const requestedPage = Number(params.page);
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const searchQuery = params.q?.trim() || '';
  const validStatuses = ['open', 'in_progress', 'waiting_parts', 'swapped', 'waiting_swap', 'waiting_payment', 'quality_check', 'completed', 'returned', 'cancelled'];
  const activeStatus = validStatuses.includes(params.status || '') ? params.status || '' : '';
  const searchCondition = searchQuery
    ? or(
        ilike(repairs.repairNumber, `%${searchQuery}%`),
        ilike(repairs.imei, `%${searchQuery}%`),
        ilike(repairs.deviceModel, `%${searchQuery}%`),
        ilike(repairs.phoneNumber, `%${searchQuery}%`),
        ilike(repairs.city, `%${searchQuery}%`),
        ilike(repairs.region, `%${searchQuery}%`),
        ilike(repairs.complaint, `%${searchQuery}%`),
        ilike(repairs.faultType, `%${searchQuery}%`),
        sql`cast(${repairs.repairType} as text) ilike ${`%${searchQuery}%`}`,
        sql`cast(${repairs.financialService} as text) ilike ${`%${searchQuery}%`}`,
        sql`cast(${repairs.warrantyStatus} as text) ilike ${`%${searchQuery}%`}`,
        sql`cast(${repairs.status} as text) ilike ${`%${searchQuery}%`}`,
        ilike(repairs.solution, `%${searchQuery}%`),
        ilike(repairs.remarks, `%${searchQuery}%`),
        ilike(customers.name, `%${searchQuery}%`),
        ilike(customers.phone, `%${searchQuery}%`),
        ilike(customers.email, `%${searchQuery}%`),
        ilike(technicians.name, `%${searchQuery}%`),
        ilike(technicians.email, `%${searchQuery}%`),
      )
    : undefined;
  const statusCondition = activeStatus ? eq(repairs.status, activeStatus as any) : undefined;
  const filteredCondition = statusCondition ? (searchCondition ? and(searchCondition, statusCondition) : statusCondition) : searchCondition;

  try {
    if (!db) {
      throw new Error("Database not initialized. Check your DATABASE_URL in Settings.");
    }
    const [statusRows, filteredRows] = await Promise.all([
      db.select({ status: repairs.status, count: count() })
        .from(repairs)
        .leftJoin(customers, eq(repairs.customerId, customers.id))
        .leftJoin(technicians, eq(repairs.technicianId, technicians.id))
        .where(searchCondition)
        .groupBy(repairs.status),
      db.select({ count: count() })
        .from(repairs)
        .leftJoin(customers, eq(repairs.customerId, customers.id))
        .leftJoin(technicians, eq(repairs.technicianId, technicians.id))
        .where(filteredCondition),
    ]);
    statusCounts = Object.fromEntries(
      statusRows.map((row: { status: string; count: number | string }) => [row.status, Number(row.count)])
    );
    allStatusTotal = Object.values(statusCounts).reduce((total, value) => total + value, 0);
    totalItems = Number(filteredRows[0]?.count || 0);
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * pageSize;

    const repairQuery = db.select({
  repair: repairs,
  customerName: customers.name,
  customerEmail: customers.email,
  customerPhone: customers.phone,
  customerCity: customers.city,
      customerRegion: customers.region,
      technicianName: technicians.name,
      technicianRole: technicians.role,
})
    .from(repairs)
    .leftJoin(customers, eq(repairs.customerId, customers.id))
    .leftJoin(technicians, eq(repairs.technicianId, technicians.id))
    .where(filteredCondition)
    .orderBy(desc(repairs.createdAt))
  ;

    let activeTeam: any[] = [];
    [allRepairs, activeTeam] = await Promise.all([
      repairQuery.limit(pageSize).offset(offset),
      // Fetch all technicians for assignment dropdown in parallel with the page query.
      db.select().from(technicians).where(eq(technicians.isActive, true)),
    ]);
    allTechnicians = activeTeam;
    assignableTechnicians = activeTeam.filter((technician: any) => technician.role === 'technician' || technician.role === 'team_lead');
  } catch (e: any) {
    console.error("Failed to fetch repairs:", e);
    error = e.message || "Failed to load repairs";
  }

  return (
    <div className="p-4 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Repairs Management</h1>
          <p className="text-muted-foreground">Manage and track all repair jobs</p>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <div className="flex gap-2">

            <ExcelExportDateRange />
            <ExcelExportButton
              endpoint="/api/repairs/export"
              filename="repairs"
              sheetName="Repairs"
            />
            <RefreshButton />
            <Link href="/repairs/new">
              <Button className="w-full md:w-auto">
                <Plus className="mr-2 h-4 w-4" />
                New Repair
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <StatusFilterCards counts={statusCounts} totalCount={allStatusTotal} activeStatus={activeStatus} />

      {error && (
        <Alert className="bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800">
          <Database className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800 dark:text-red-200">
            {error}. Go to Settings to check your database connection.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <RepairsListClient
            repairs={allRepairs}
            technicians={assignableTechnicians}
            searchQuery={searchQuery}
            status={activeStatus}
            totalItems={totalItems}
            page={Math.min(page, Math.max(1, Math.ceil(totalItems / pageSize)))}
            pageSize={pageSize}
            canDelete={canDelete}
          />
        </div>

        <div className="space-y-6">
          <CSVImporter />

          {/* Team Assignment Panel */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Users className="h-4 w-4" />
                Team Members
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {allTechnicians.length > 0 ? allTechnicians.map((tech: any) => (
                  <div key={tech.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="text-sm font-medium">{tech.name}</p>
                      <p className="text-xs text-muted-foreground">{tech.specialization || 'Generalist'}</p>
                    </div>
                    <Badge variant="outline" className={
                      tech.role === 'admin' ? 'bg-red-100 text-red-700 border-red-200' :
                      tech.role === 'team_lead' ? 'bg-purple-100 text-purple-700 border-purple-200' :
                      tech.role === 'viewer' ? 'bg-slate-100 text-slate-700 border-slate-200' :
                      'bg-blue-100 text-blue-700 border-blue-200'
                    }>
                      {tech.role === 'admin' ? 'Admin' : tech.role === 'team_lead' ? 'Team Lead' : tech.role === 'viewer' ? 'Viewer' : 'Technician'}
                    </Badge>
                  </div>
                )) : (
                  <p className="text-sm text-muted-foreground">No team members yet.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
