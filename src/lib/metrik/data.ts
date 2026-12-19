import "server-only";
import { cache } from "react";
import demo from "../../../data/metrik-demo.json";
import type { Envelope } from "./types";
export const getMetrikData = cache(async function getMetrikData() {
  const url = process.env.METRIK_DATA_URL;
  let envelope: Envelope;
  if (url) {
    const response = await fetch(url, { next: { revalidate: 60 } });
    if (!response.ok) throw new Error("Unable to load Metrik data.");
    envelope = await response.json() as Envelope;
  } else {
    envelope = demo;
  }
  if (!envelope.success || !envelope.data) throw new Error(envelope.error?.message ?? "Metrik data is unavailable.");
  return { data: envelope.data, meta: envelope.meta };
});