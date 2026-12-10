-- Add repair workflow statuses without rewriting existing data.
ALTER TYPE "public"."status" ADD VALUE IF NOT EXISTS 'swapped';
ALTER TYPE "public"."status" ADD VALUE IF NOT EXISTS 'waiting_swap';
ALTER TYPE "public"."status" ADD VALUE IF NOT EXISTS 'waiting_payment';
