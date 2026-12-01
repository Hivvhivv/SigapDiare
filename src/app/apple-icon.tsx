import { renderAppIcon } from "@/components/layout/app-icon";

// Ikon "Tambahkan ke Layar Utama" di iPhone/iPad.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return renderAppIcon(180);
}
