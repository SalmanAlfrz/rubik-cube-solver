import type { Metadata } from "next";
import { CameraScan } from "@/components/solver/camera-scan";

export const metadata: Metadata = { title: "Scan dengan kamera" };

export default function ScanPage() {
  return <CameraScan />;
}
