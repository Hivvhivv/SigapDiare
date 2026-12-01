import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "SIGAP DIARE", template: "%s · SIGAP DIARE" },
  description: "Sahabat Ayah Bunda untuk Cegah dan Tangani Diare pada Si Kecil.",
};

// Putih, sama dengan header: bilah alamat Chrome Android menyatu seperti aplikasi.
// viewportFit cover: agar env(safe-area-inset-*) terisi untuk tab bar bawah.
export const viewport: Viewport = {
  themeColor: "#ffffff",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
