import type { BodyType, Fuel, Transmission, DocKind, BookingStatus } from "@prisma/client";

export const BODY_TYPES: { code: BodyType; label: string; plural: string; icon: string }[] = [
  { code: "SEDAN", label: "Sedan", plural: "Sedans", icon: "sedan" },
  { code: "HATCHBACK", label: "Hatchback", plural: "Hatchbacks", icon: "hatch" },
  { code: "SUV", label: "SUV", plural: "SUVs", icon: "suv" },
  { code: "PICKUP", label: "Bakkie", plural: "Bakkies", icon: "pickup" },
  { code: "MINIBUS", label: "Minibus", plural: "Minibuses", icon: "bus" },
  { code: "VAN", label: "Van", plural: "Vans", icon: "van" },
  { code: "LUXURY", label: "Luxury", plural: "Luxury cars", icon: "lux" },
];

export const TRANSMISSIONS: { code: Transmission; label: string }[] = [
  { code: "AUTOMATIC", label: "Automatic" },
  { code: "MANUAL", label: "Manual" },
];

export const FUELS: { code: Fuel; label: string }[] = [
  { code: "PETROL", label: "Petrol" },
  { code: "DIESEL", label: "Diesel" },
  { code: "HYBRID", label: "Hybrid" },
  { code: "ELECTRIC", label: "Electric" },
];

/** Features a host can tick. Stored as these keys. */
export const FEATURES: { key: string; label: string }[] = [
  { key: "aircon", label: "Air conditioning" },
  { key: "4x4", label: "4x4" },
  { key: "bluetooth", label: "Bluetooth audio" },
  { key: "carplay", label: "Apple CarPlay or Android Auto" },
  { key: "reverse-camera", label: "Reverse camera" },
  { key: "gps", label: "GPS navigation" },
  { key: "child-seat", label: "Child seat on request" },
  { key: "roof-rack", label: "Roof rack" },
  { key: "tow-bar", label: "Tow bar" },
  { key: "canopy", label: "Bakkie canopy" },
  { key: "spare-wheel", label: "Full size spare wheel" },
  { key: "tracker", label: "Vehicle tracker" },
];

export const bodyLabel = (c: BodyType) => BODY_TYPES.find((b) => b.code === c)?.label ?? c;
export const transmissionLabel = (c: Transmission) => TRANSMISSIONS.find((b) => b.code === c)?.label ?? c;
export const fuelLabel = (c: Fuel) => FUELS.find((b) => b.code === c)?.label ?? c;
export const featureLabel = (k: string) => FEATURES.find((f) => f.key === k)?.label ?? k;
export const isBodyType = (v: string): v is BodyType => BODY_TYPES.some((b) => b.code === v);
export const isTransmission = (v: string): v is Transmission => v === "AUTOMATIC" || v === "MANUAL";
export const isFuel = (v: string): v is Fuel => FUELS.some((b) => b.code === v);

export const DOC_LABEL: Record<DocKind, string> = {
  NATIONAL_ID: "National ID or passport",
  DRIVERS_LICENCE: "Driver's licence",
  VEHICLE_REGISTRATION: "Vehicle registration book",
  INSURANCE: "Insurance certificate",
  BUSINESS_REGISTRATION: "Business registration",
};

export const STATUS_LABEL: Record<BookingStatus, string> = {
  REQUESTED: "Waiting for host",
  CONFIRMED: "Confirmed",
  ACTIVE: "On the road",
  COMPLETED: "Completed",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
};

export const STATUS_TONE: Record<BookingStatus, string> = {
  REQUESTED: "amber",
  CONFIRMED: "teal",
  ACTIVE: "blue",
  COMPLETED: "green",
  DECLINED: "grey",
  CANCELLED: "grey",
  EXPIRED: "grey",
};

export function carTitle(c: { make: string; model: string; year?: number }): string {
  return `${c.make} ${c.model}${c.year ? ` ${c.year}` : ""}`;
}

export function rating(c: { ratingSum: number; ratingCount: number }): number | null {
  return c.ratingCount > 0 ? c.ratingSum / c.ratingCount : null;
}

export const MAX_PHOTOS = 12;
