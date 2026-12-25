import type { Metadata } from "next";
import { Suspense } from "react";
import { Page } from "@/ui/parts";
import { TestPay } from "./TestPay";

export const metadata: Metadata = { title: "Test payment", robots: { index: false } };

export default function PayTest() {
  return <Page><Suspense><TestPay /></Suspense></Page>;
}
