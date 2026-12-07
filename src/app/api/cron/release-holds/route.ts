import { revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/server/catalog";
import { releaseExpiredHolds } from "@/server/orders";

// run this every few minutes from a cron job, frees stock from abandoned payments
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`)
    return Response.json({ error: "unauthorized" }, { status: 401 });
  const released = await releaseExpiredHolds();
  if (released) revalidateTag(CATALOG_TAG, "max");
  return Response.json({ released });
}
