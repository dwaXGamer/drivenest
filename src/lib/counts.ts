import "server-only";
import { cache } from "react";
import { db } from "./db";

export const headerCounts = cache(async (userId: string, host: boolean) => {
  const [messages, notes, requests] = await Promise.all([
    db.message.count({ where: { toId: userId, readAt: null } }),
    db.notification.count({ where: { userId, readAt: null } }),
    host ? db.booking.count({ where: { hostId: userId, status: "REQUESTED" } }) : Promise.resolve(0),
  ]);
  return { messages, notes, requests };
});
