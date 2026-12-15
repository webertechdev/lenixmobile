import { db } from '@/lib/db';
import { repairs, customers, repairParts, repairServices, inventory, statusHistory } from '@/drizzle/schema';
import { logAction } from '@/features/audit/services/audit-service';
import { count, eq, sql, and, desc } from 'drizzle-orm';
export async function generateRepairNumber() {
  const year = new Date().getFullYear();
  const prefix = `LNX-${year}-`;

  const lastRepair = await db
    .select({
      repairNumber: repairs.repairNumber,
    })
    .from(repairs)
    .where(sql`${repairs.repairNumber} LIKE ${prefix + '%'}`)
    .orderBy(sql`${repairs.repairNumber} DESC`)
    .limit(1);

  let nextNumber = 1;

  if (lastRepair.length > 0) {
    const last = lastRepair[0].repairNumber;
    const numericPart = parseInt(last.replace(prefix, ""), 10);

    if (!isNaN(numericPart)) {
      nextNumber = numericPart + 1;
    }
  }

  return `${prefix}${String(nextNumber).padStart(6, "0")}`;
}

export async function createRepair(data: any, userId: number | null) {
  const imei = String(data.imei || '').trim();
  const [existingRepair] = imei ? await db
    .select()
    .from(repairs)
    .where(eq(repairs.imei, imei))
    .orderBy(desc(sql`CASE WHEN ${repairs.status} <> 'completed' THEN 1 ELSE 0 END`), desc(repairs.createdAt), desc(repairs.id))
    .limit(1) : [];

  if (existingRepair && existingRepair.status !== 'completed') {
    const error: any = new Error('An active repair already exists for this IMEI. Open that repair instead of creating another job.');
    error.statusCode = 409;
    error.existingRepairId = existingRepair.id;
    throw error;
  }

  const repairNumber = await generateRepairNumber();
  
  let customerId = data.customerId;
  
  // If customerId is missing but customerName is provided, create a new customer
  if (!customerId && data.customerName) {
    const [newCustomer] = await db.insert(customers).values({
      name: data.customerName,
      phone: data.phoneNumber,
      city: data.city,
      region: data.region,
    }).returning();
    customerId = newCustomer.id;
  }

  // Remove customerName from data before inserting into repairs table
  const { customerName, aftersalesHandlerDetails, otherRepairIssue, otherRepairIssueDetails, solutionOtherDetails, cityOther, faultTypeOther, ...repairData } = data;

  if (!customerId) {
    throw new Error("Customer is required. Please provide a Customer Name or select an existing Customer.");
  }

  let previousRepairId = repairData.previousRepairId ? Number(repairData.previousRepairId) : null;
  let repairSequence = 1;
  if (previousRepairId) {
    const [previousRepair] = await db.select().from(repairs).where(eq(repairs.id, previousRepairId)).limit(1);
    if (!previousRepair || previousRepair.imei !== imei || previousRepair.status !== 'completed') {
      throw new Error('The selected previous repair is not a completed repair for this IMEI.');
    }
    repairSequence = Number(previousRepair.repairSequence || 1) + 1;
  }

  const [newRepair] = await db.insert(repairs).values({
    ...repairData,
    customerId: typeof customerId === 'string' ? parseInt(customerId) : customerId,
    technicianId: repairData.technicianId ? parseInt(repairData.technicianId) : null,
    imei,
    previousRepairId,
    repairSequence,
    repairNumber,
    dateReceived: repairData.dateReceived ? new Date(repairData.dateReceived) : new Date(),
  }).returning();
  
  await logAction('repairs', newRepair.id, userId, 'INSERT', null, newRepair);
  return newRepair;
}
export async function updateRepair(id: number, data: any, userId: number) {
  const [oldRepair] = await db
    .select()
    .from(repairs)
    .where(eq(repairs.id, id));

  // Remove fields that should never be updated
  const {
    id: _id,
    repairNumber: _repairNumber,
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    customerName,
    aftersalesHandlerDetails,
    otherRepairIssue,
    otherRepairIssueDetails,
    solutionOtherDetails,
    cityOther,
    faultTypeOther,
    customer,
    technician,
    ...updateData
  } = data;

  if (oldRepair && customerName !== undefined) {
    await db.update(customers).set({
      name: String(customerName),
      ...(updateData.phoneNumber !== undefined ? { phone: String(updateData.phoneNumber) } : {}),
      ...(updateData.city !== undefined ? { city: updateData.city || null } : {}),
      ...(updateData.region !== undefined ? { region: updateData.region || null } : {}),
      updatedAt: new Date(),
    }).where(eq(customers.id, oldRepair.customerId));
  }

  // Convert numeric IDs
  if (updateData.customerId !== undefined && updateData.customerId !== null) {
    updateData.customerId = Number(updateData.customerId);
  }

  if (updateData.technicianId !== undefined && updateData.technicianId !== null) {
    updateData.technicianId = Number(updateData.technicianId);
  }

  // Convert date strings into Date objects
  if (updateData.dateReceived) {
    updateData.dateReceived = new Date(updateData.dateReceived);
  }

  if (updateData.dateCompleted) {
    updateData.dateCompleted = new Date(updateData.dateCompleted);
  }

  // Remove undefined values
  Object.keys(updateData).forEach((key) => {
    if (updateData[key] === undefined) {
      delete updateData[key];
    }
  });

  const [updatedRepair] = await db
    .update(repairs)
    .set({
      ...updateData,
      ...(updateData.status === 'completed' && !updateData.dateCompleted
        ? { dateCompleted: new Date() }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(repairs.id, id))
    .returning();

  if (oldRepair && updatedRepair && oldRepair.status !== updatedRepair.status) {
    await db.insert(statusHistory).values({
      repairId: id,
      previousStatus: oldRepair.status,
      newStatus: updatedRepair.status,
      changedBy: userId,
    });
  }

  await logAction(
    "repairs",
    id,
    userId,
    "UPDATE",
    oldRepair,
    updatedRepair
  );

  return updatedRepair;
}

export async function checkImeiExists(imei: string) {
  const result = await db.select({ count: count() }).from(repairs).where(eq(repairs.imei, imei));
  return (result[0]?.count || 0) > 0;
}

export async function addPartToRepair(repairId: number, partId: number, quantity: number, userId: number) {
  const [part] = await db.select().from(inventory).where(eq(inventory.id, partId));
  if (!part) throw new Error('Part not found');
  
  const [newRepairPart] = await db.insert(repairParts).values({
    repairId,
    partId,
    quantity,
    unitPrice: part.unitPrice,
  }).returning();

  // Update inventory quantity
  await db.update(inventory)
    .set({ quantity: sql`${inventory.quantity} - ${quantity}` })
    .where(eq(inventory.id, partId));
    
  await logAction('repair_parts', newRepairPart.id, userId, 'INSERT', null, newRepairPart);
  return newRepairPart;
}

export async function deleteRepair(id: number, userId: number) {
  const [oldRepair] = await db.select().from(repairs).where(eq(repairs.id, id));
  if (!oldRepair) throw new Error('Repair not found');
  
  // Delete every dependent record first because the existing foreign keys use ON DELETE NO ACTION.
  await db.delete(repairServices).where(eq(repairServices.repairId, id));
  await db.delete(repairParts).where(eq(repairParts.repairId, id));
  await db.delete(statusHistory).where(eq(statusHistory.repairId, id));
  
  const [deletedRepair] = await db.delete(repairs)
    .where(eq(repairs.id, id))
    .returning();
    
  await logAction('repairs', id, userId, 'DELETE', oldRepair, null);
  return deletedRepair;
}

export async function getRepairParts(repairId: number) {
  return await db.select({
    id: repairParts.id,
    partName: inventory.partName,
    partCode: inventory.partCode,
    quantity: repairParts.quantity,
    unitPrice: repairParts.unitPrice,
  })
  .from(repairParts)
  .leftJoin(inventory, eq(repairParts.partId, inventory.id))
  .where(eq(repairParts.repairId, repairId));
}
