import { PrismaClient } from "@prisma/client";

/*
 * Prisma client singleton.
 * In dev, Next.js hot-reload re-evaluates modules — caching the client on
 * globalThis prevents exhausting MongoDB Atlas connections.
 *
 * Usage (API routes / server components):
 *   import { db } from "@/lib/db";
 *   const items = await db.registryItem.findMany();
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
