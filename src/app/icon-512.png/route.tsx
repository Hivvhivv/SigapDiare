import { renderAppIcon } from "@/components/layout/app-icon";

// Ikon PWA 512×512 untuk manifest dan notifikasi.
export function GET() {
  return renderAppIcon(512);
}
