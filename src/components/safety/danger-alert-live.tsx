"use client";

import { Phone, Siren } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DANGER_REMINDER, EMERGENCY_NUMBER } from "@/content/copy/danger";
import type { DangerSign } from "@/lib/safety/danger-signs";
import { DangerAlert } from "./danger-alert";

/**
 * DangerAlert untuk formulir yang panjang (pelacak, panduan takaran). Peringatan lengkap TIDAK dibuat menempel:
 * di layar 360×640 tingginya ~490 px sehingga menutupi seluruh formulir dan tombol Simpan. Sebagai gantinya, bar
 * ringkas (ikon + teks + warna + tombol 119) muncul di atas layar selama peringatan lengkap tidak terlihat.
 */
export function DangerAlertLive({ signs, title }: { signs: DangerSign[]; title?: string }) {
  const alertRef = useRef<HTMLDivElement>(null);
  const [alertVisible, setAlertVisible] = useState(true);

  useEffect(() => {
    const element = alertRef.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setAlertVisible(entry.isIntersecting), { rootMargin: "-64px 0px 0px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={alertRef}>
        <DangerAlert signs={signs} title={title} />
      </div>
      {!alertVisible && (
        <div className="fixed inset-x-3 top-16 z-20 mx-auto max-w-[720px] lg:top-20">
          <div className="flex items-center gap-3 rounded-lg border border-l-[6px] border-danger-border border-l-danger bg-danger-soft py-2 pr-2 pl-3 shadow-[0_4px_12px_rgb(15_23_42/0.12)]">
            <Siren aria-hidden className="size-6 shrink-0 text-danger" />
            <p className="flex-1 text-label font-semibold text-danger-strong">{DANGER_REMINDER}</p>
            <a
              href={`tel:${EMERGENCY_NUMBER}`}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-danger px-4 text-label font-semibold text-white hover:bg-danger-strong"
            >
              <Phone aria-hidden className="size-4" />
              {EMERGENCY_NUMBER}
            </a>
          </div>
        </div>
      )}
    </>
  );
}
