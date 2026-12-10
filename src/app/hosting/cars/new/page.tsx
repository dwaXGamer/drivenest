import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireHost } from "@/lib/auth";
import { PageHead } from "@/components/bits";
import { CarForm } from "@/components/CarForms";

export const metadata: Metadata = { title: "Add a car" };

export default async function NewCar() {
  const user = await requireHost("/hosting/cars/new");
  const me = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { province: true, city: true } });
  return (
    <>
      <PageHead title="Add a car" sub="Details first. Next you add photos and the registration book, then list it." crumbs={[{ href: "/hosting/cars", label: "My cars" }]} />
      <div className="card pad-lg"><CarForm defaults={me} /></div>
    </>
  );
}
