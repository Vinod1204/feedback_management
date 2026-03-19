import { Counter } from "../models/Counter.js";

export async function generateTrackingId() {
  const year = new Date().getFullYear();
  const key = `case-${year}`;

  const counter = await Counter.findOneAndUpdate(
    { key },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );

  const sequence = String(counter.seq).padStart(3, "0");
  return `NEO-${year}-${sequence}`;
}
