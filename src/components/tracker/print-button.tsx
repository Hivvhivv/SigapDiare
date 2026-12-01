"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintButton({ label }: { label: string }) {
  return (
    <Button type="button" onClick={() => window.print()} className="w-full sm:w-auto print:hidden">
      <Printer aria-hidden className="size-5" />
      {label}
    </Button>
  );
}
