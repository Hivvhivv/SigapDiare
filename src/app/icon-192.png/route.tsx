import { renderAppIcon } from "@/components/layout/app-icon";

// Ikon PWA 192×192 untuk manifest dan notifikasi.
export function GET() {
  return renderAppIcon(192);
}
