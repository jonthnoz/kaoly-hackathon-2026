import type { Metadata } from "next";
import { getOverview } from "@/lib/data";
import Stage from "@/components/desk/Stage";

export const metadata: Metadata = { title: "Froid-Pass — mode scène" };

export default function StagePage() {
  return <Stage overview={getOverview()} />;
}
