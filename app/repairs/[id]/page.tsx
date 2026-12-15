export const dynamic = 'force-dynamic';

import { db } from '@/lib/db';
import { repairs, customers, technicians, repairParts, inventory } from '@/drizzle/schema';
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FileText, Printer, ArrowLeft, UserCheck, CheckCircle, Clock, Package, Wrench, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { JobCardPrinter } from '@/features/repairs/components/JobCardPrinter';
import { AssignTechnicianButton } from '@/features/repairs/components/AssignTechnicianButton';
import { RepairActions } from '@/features/repairs/components/RepairActions';
import { StatusUpdateActions } from '@/features/repairs/components/StatusUpdateActions';
import { RepairCharges } from '@/features/repairs/components/RepairCharges';
import { getCurrentDbUser } from '@/lib/auth/permissions';
import { RepairInlineEditor } from '@/features/repairs/components/RepairInlineEditor';

export default async function RepairDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ page?: string; pageSize?: string; q?: string; status?: string }> }) {
  const { id } = await params;
  const repairId = parseInt(id);
  if (!Number.isInteger(repairId) || repairId < 1) notFound();
  const { dbUser } = await getCurrentDbUser();
  const canDelete = dbUser?.role === 'admin';
  const canEditDetails = Boolean(dbUser && dbUser.role !== 'viewer');
  const listParams = await searchParams;
  const searchQuery = listParams.q?.trim() || "";
  const validStatuses = ["open", "in_progress", "waiting_parts", "swapped", "waiting_swap", "waiting_payment", "quality_check", "completed", "returned", "cancelled"];
  const activeStatus = validStatuses.includes(listParams.status || "") ? listParams.status || "" : "";
  const searchCondition = searchQuery ? or(
    ilike(repairs.repairNumber, `%${searchQuery}%`), ilike(repairs.imei, `%${searchQuery}%`), ilike(repairs.deviceModel, `%${searchQuery}%`),
    ilike(repairs.phoneNumber, `%${searchQuery}%`), ilike(repairs.city, `%${searchQuery}%`), ilike(repairs.region, `%${searchQuery}%`),
    ilike(repairs.complaint, `%${searchQuery}%`), ilike(repairs.faultType, `%${searchQuery}%`),
    sql`cast(${repairs.repairType} as text) ilike ${`%${searchQuery}%`}`, sql`cast(${repairs.financialService} as text) ilike ${`%${searchQuery}%`}`,
    sql`cast(${repairs.warrantyStatus} as text) ilike ${`%${searchQuery}%`}`, sql`cast(${repairs.status} as text) ilike ${`%${searchQuery}%`}`,
    ilike(repairs.solution, `%${searchQuery}%`), ilike(repairs.remarks, `%${searchQuery}%`),
    ilike(customers.name, `%${searchQuery}%`), ilike(customers.phone, `%${searchQuery}%`), ilike(customers.email, `%${searchQuery}%`),
    ilike(technicians.name, `%${searchQuery}%`), ilike(technicians.email, `%${searchQuery}%`)
  ) : undefined;
  const statusCondition = activeStatus ? eq(repairs.status, activeStatus as any) : undefined;
  const navigationCondition = statusCondition ? (searchCondition ? and(searchCondition, statusCondition) : statusCondition) : searchCondition;
  const navigationQuery = new URLSearchParams();
  for (const key of ["q", "status", "page", "pageSize"] as const) { if (listParams[key]) navigationQuery.set(key, listParams[key]!); }
  const navigationSuffix = navigationQuery.toString() ? `?${navigationQuery.toString()}` : "";
  
  const result = await db.select({
    repair: repairs,
    customerName: customers.name,
    technicianName: technicians.name
  })
  .from(repairs)
  .leftJoin(customers, eq(repairs.customerId, customers.id))
  .leftJoin(technicians, eq(repairs.technicianId, technicians.id))
  .where(eq(repairs.id, repairId));

  if (!result.length) notFound();

  const repairIds = await db
    .select({ id: repairs.id })
    .from(repairs)
    .leftJoin(customers, eq(repairs.customerId, customers.id))
    .leftJoin(technicians, eq(repairs.technicianId, technicians.id))
    .where(navigationCondition)
    .orderBy(desc(repairs.createdAt), desc(repairs.id));
  const currentIndex = repairIds.findIndex((repair: { id: number }) => repair.id === repairId);
  const previousRepairId = currentIndex > 0 ? repairIds[currentIndex - 1].id : null;
  const nextRepairId = currentIndex >= 0 && currentIndex < repairIds.length - 1
    ? repairIds[currentIndex + 1].id
    : null;

  const partsUsed = await db.select({
    id: repairParts.id,
    partName: inventory.partName,
    quantity: repairParts.quantity,
    unitPrice: repairParts.unitPrice,
  })
  .from(repairParts)
  .leftJoin(inventory, eq(repairParts.partId, inventory.id))
  .where(eq(repairParts.repairId, repairId));

  const previousRepair = result[0].repair.previousRepairId
    ? (await db.select({ id: repairs.id, repairNumber: repairs.repairNumber, status: repairs.status, repairSequence: repairs.repairSequence })
      .from(repairs)
      .where(eq(repairs.id, result[0].repair.previousRepairId))
      .limit(1))[0] || null
    : null;

  // Fetch all active technicians for assignment
  const allTechnicians = (await db.select().from(technicians).where(eq(technicians.isActive, true)))
    .filter((technician: any) => technician.role !== 'viewer');

  const repairData = {
    ...result[0].repair,
    customerName: result[0].customerName,
    technicianName: result[0].technicianName,
    partsUsed,
    previousRepair
  };

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <Link href={`/repairs${navigationSuffix}`}>
            <Button variant="ghost" size="icon"><ArrowLeft /></Button>
          </Link>
          <h1 className="text-3xl font-bold">{repairData.repairNumber}</h1>
          <Badge variant="outline">{repairData.status.toUpperCase()}</Badge>
          {repairData.repairSequence > 1 && <Badge variant="secondary">{repairData.repairSequence}{repairData.repairSequence === 2 ? 'nd' : repairData.repairSequence === 3 ? 'rd' : 'th'} repair</Badge>}
        </div>
        <div className="flex gap-2">
          <div className="flex items-center gap-1 mr-2">
            {previousRepairId ? (
              <Link href={`/repairs/${previousRepairId}${navigationSuffix}`}>
                <Button variant="outline" size="sm">
                  <ChevronLeft className="mr-1 h-4 w-4" />
                  Previous
                </Button>
              </Link>
            ) : (
              <Button variant="outline" size="sm" disabled>
                <ChevronLeft className="mr-1 h-4 w-4" />
                Previous
              </Button>
            )}
            {nextRepairId ? (
              <Link href={`/repairs/${nextRepairId}${navigationSuffix}`}>
                <Button variant="outline" size="sm">
                  Next
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <Button variant="outline" size="sm" disabled>
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            )}
          </div>
          <JobCardPrinter repair={repairData} />
          <RepairActions repairId={repairId} repairNumber={repairData.repairNumber} canDelete={canDelete} />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Repair Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Device Model</p>
                <p className="font-medium">{repairData.deviceModel}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">IMEI</p>
                <p className="font-medium">{repairData.imei}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Date Received</p>
                <p className="font-medium">{repairData.dateReceived ? new Date(repairData.dateReceived).toLocaleDateString('en-GB') : 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Fault Type</p>
                <p className="font-medium">{repairData.faultType || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Financial Service</p>
                <Badge variant="secondary">{repairData.financialService.toUpperCase()}</Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Technician</p>
                <div className="flex items-center gap-2">
                  <p className="font-medium">{repairData.technicianName || 'Not Assigned'}</p>
                  <AssignTechnicianButton 
                    repairId={repairId} 
                    technicians={allTechnicians}
                    currentTechnicianId={repairData.technicianId}
                  />
                </div>
              </div>
            </div>
            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground">Complaint</p>
              <p className="mt-1">{repairData.complaint}</p>
            </div>
            {repairData.previousRepair && <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground">Previous repair on this phone</p>
              <Link href={`/repairs/${repairData.previousRepair.id}${navigationSuffix}`} className="mt-1 inline-flex items-center gap-2 font-medium text-primary hover:underline">
                {repairData.previousRepair.repairNumber} · {repairData.previousRepair.status.toUpperCase()}
              </Link>
            </div>}
            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground font-semibold text-green-700">Solution</p>
              <p className="mt-1 p-3 bg-green-950/40 rounded-md border border-green-800 text-green-100">{repairData.solution || 'Not recorded'}</p>
            </div>
            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground font-semibold">Comments</p>
              <p className="mt-1 whitespace-pre-wrap">{repairData.remarks || 'No comments recorded.'}</p>
            </div>
            <div className="pt-4 border-t flex flex-wrap items-center gap-3">
              <div><p className="text-sm text-muted-foreground">Paid</p><Badge variant="outline">{repairData.warrantyStatus === 'out_of_warranty' ? (repairData.paid ? 'Yes' : 'No') : 'Not applicable'}</Badge></div>
              {repairData.paid && repairData.paymentConfirmation && <div className="min-w-0"><p className="text-sm text-muted-foreground">Payment Confirmation</p><p className="max-w-xl whitespace-pre-wrap break-words">{repairData.paymentConfirmation}</p></div>}
              <RepairInlineEditor repairId={repairId} canEdit={canEditDetails} solution={repairData.solution} comments={repairData.remarks} warrantyStatus={repairData.warrantyStatus} paid={repairData.paid} paymentConfirmation={repairData.paymentConfirmation} customerType={repairData.customerType} givenOut={repairData.givenOut} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Parts Used</CardTitle>
          </CardHeader>
          <CardContent>
            {repairData.partsUsed.length > 0 ? (
              <div className="space-y-2">
                {repairData.partsUsed.map((part: any) => (
                  <div key={part.id} className="flex justify-between items-center text-sm p-2 bg-slate-800/50 rounded border">
                    <span>{part.partName} (x{part.quantity})</span>
                    <span className="font-mono">${(parseFloat(part.unitPrice) * part.quantity).toFixed(2)}</span>
                  </div>
                ))}
                <div className="pt-2 border-t flex justify-between font-bold">
                  <span>Total Parts Cost</span>
                  <span>${repairData.partsUsed.reduce((acc: number, p: any) => acc + (parseFloat(p.unitPrice) * p.quantity), 0).toFixed(2)}</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4 italic">No parts added yet.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Customer Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Name</p>
              <p className="font-medium">{repairData.customerName || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Phone</p>
              <p className="font-medium">{repairData.phoneNumber}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Location</p>
              <p className="font-medium">{repairData.city}, {repairData.region}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Customer Type</p>
              <Badge variant="outline" className={repairData.customerType === 'walk_in' ? 'bg-amber-50 text-amber-700' : repairData.customerType === 'parcel' ? 'bg-indigo-50 text-indigo-700' : ''}>
                {repairData.customerType === 'walk_in' ? 'Walk-in · Urgent' : repairData.customerType === 'parcel' ? 'Parcel' : 'Not marked'}
              </Badge>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Onfon Aftersale Handler</p>
              <p className="font-medium">{repairData.aftersalesHandler || 'Not recorded'}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Given Out</p>
              <Badge variant="outline" className={repairData.givenOut ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-700'}>
                {repairData.givenOut ? 'Yes' : 'No'}
              </Badge>
            </div>
          </CardContent>
        </Card>
        <RepairCharges repairId={repairId} />

        {/* Status Update Card for Team Lead / Admin */}
        <Card className="md:col-span-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Status Update
            </CardTitle>
          </CardHeader>
          <CardContent>
            <StatusUpdateActions repairId={repairId} currentStatus={repairData.status} />
          </CardContent>
        </Card>

        <Card className="md:col-span-3">
          <CardHeader>
            <CardTitle>Device Photos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="aspect-square bg-slate-100 rounded-lg flex items-center justify-center border-2 border-dashed border-slate-200 overflow-hidden">
                {repairData.photoFront ? (
                  <img src={repairData.photoFront} alt="Front Photo" className="w-full h-full object-cover" />
                ) : (
                  <p className="text-xs text-muted-foreground text-center px-2">Front Photo</p>
                )}
              </div>
              <div className="aspect-square bg-slate-100 rounded-lg flex items-center justify-center border-2 border-dashed border-slate-200 overflow-hidden">
                {repairData.photoBack ? (
                  <img src={repairData.photoBack} alt="Back Photo" className="w-full h-full object-cover" />
                ) : (
                  <p className="text-xs text-muted-foreground text-center px-2">Back Photo</p>
                )}
              </div>
              <div className="aspect-square bg-slate-100 rounded-lg flex items-center justify-center border-2 border-dashed border-slate-200 overflow-hidden">
                {repairData.photoRepair ? (
                  <img src={repairData.photoRepair} alt="Repair Photo" className="w-full h-full object-cover" />
                ) : (
                  <p className="text-xs text-muted-foreground text-center px-2">Internal Photo</p>
                )}
              </div>
              <div className="aspect-square bg-slate-100 rounded-lg flex items-center justify-center border-2 border-dashed border-slate-200 overflow-hidden">
                {repairData.photoFinalQA ? (
                  <img src={repairData.photoFinalQA} alt="Final QA Photo" className="w-full h-full object-cover" />
                ) : (
                  <p className="text-xs text-muted-foreground text-center px-2">Final QA Photo</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
