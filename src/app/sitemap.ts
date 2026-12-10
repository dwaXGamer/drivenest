import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { PUBLIC_CAR } from "@/lib/search";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.SITE_URL || "http://localhost:3400").replace(/\/+$/, "");
  const [cars, hosts] = await Promise.all([
    db.car.findMany({ where: PUBLIC_CAR, select: { id: true, updatedAt: true }, take: 5000 }),
    db.user.findMany({ where: { hostStatus: "ACTIVE", status: "ACTIVE" }, select: { id: true, updatedAt: true }, take: 5000 }),
  ]);
  return [
    ...["", "/cars", "/host", "/how-it-works", "/help", "/rules"].map((p) => ({ url: `${base}${p}` })),
    ...cars.map((c) => ({ url: `${base}/cars/${c.id}`, lastModified: c.updatedAt })),
    ...hosts.map((h) => ({ url: `${base}/hosts/${h.id}`, lastModified: h.updatedAt })),
  ];
}
