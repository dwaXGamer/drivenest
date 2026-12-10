import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireRenter } from "@/lib/auth";
import { CARD_SELECT, PUBLIC_CAR } from "@/lib/search";
import { CarCard } from "@/components/CarCard";
import { Empty, PageHead } from "@/components/bits";

export const metadata: Metadata = { title: "Saved cars" };

export default async function Favourites() {
  const user = await requireRenter("/favourites");
  const favs = await db.favourite.findMany({ where: { userId: user.id, car: PUBLIC_CAR }, select: { car: { select: CARD_SELECT } }, orderBy: { createdAt: "desc" } });
  return (
    <div className="wrap">
      <PageHead title="Saved cars" sub="Cars you saved for later." />
      {favs.length ? <div className="cars">{favs.map((f) => <CarCard key={f.car.id} car={f.car} />)}</div> : <div className="card"><Empty icon="heart" title="No saved cars"><p>Tap Save on any car to keep it here.</p><a className="btn amber" href="/cars">Find a car</a></Empty></div>}
    </div>
  );
}
