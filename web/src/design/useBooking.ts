"use client";

import { useState } from "react";
import { days, services } from "@/demo/data";

/** Choices only. From Phase 2 the server decides price, deposit, duration and free times. */
export function useBooking(initialService = "retwist") {
  const [serviceId, setServiceId] = useState(initialService);
  const [dayId, setDayId] = useState("thu");
  const [slot, setSlot] = useState<string | null>(null);
  const [asked, setAsked] = useState(false);

  const service = services.find((s) => s.id === serviceId) ?? services[0]!;
  const day = days.find((d) => d.id === dayId) ?? days[0]!;

  return {
    service,
    day,
    slot,
    asked,
    progress: slot ? (asked ? 1 : 0.84) : 0.6,
    chooseService: (id: string) => {
      setServiceId(id);
      setAsked(false);
    },
    chooseDay: (id: string) => {
      setDayId(id);
      setSlot(null);
      setAsked(false);
    },
    chooseSlot: (s: string) => {
      setSlot(s);
      setAsked(false);
    },
    ask: () => setAsked(true),
  };
}
