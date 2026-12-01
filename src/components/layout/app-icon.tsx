import { ImageResponse } from "next/og";

// Ikon aplikasi (PWA, apple-touch-icon) dari logo yang sama dengan LogoMark (src/components/layout/logo.tsx).
// Warna ditulis langsung karena ImageResponse tidak membaca token Tailwind.
const PRIMARY = "#2563eb";
const ACCENT = "#0ea5e9";

export function renderAppIcon(size: number) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: PRIMARY }}>
        <svg width={size * 0.7} height={size * 0.7} viewBox="0 0 40 40">
          <path d="M20 8c-4.6 6-8 10.4-8 14.6A8 8 0 0 0 28 22.6C28 18.4 24.6 14 20 8Z" fill="#fff" />
          <path d="M18.6 19.5h2.8v2.6H24v2.8h-2.6v2.6h-2.8v-2.6H16v-2.8h2.6z" fill={ACCENT} />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
