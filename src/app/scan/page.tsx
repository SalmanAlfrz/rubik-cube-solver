import { CameraScan } from "@/components/solver/camera-scan";
import { pageTitle } from "@/i18n/server";

export const generateMetadata = pageTitle((m) => m.home.scan);

export default function ScanPage() {
  return <CameraScan />;
}
