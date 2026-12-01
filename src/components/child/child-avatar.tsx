import { Bird, Cat, Dog, Fish, Flower2, Rabbit, Star, Turtle, type LucideIcon } from "lucide-react";
import { CHILD_AVATARS, type ChildAvatarKey } from "@/content/copy/avatars";
import { cn } from "@/lib/utils";

const AVATAR_STYLE: Record<ChildAvatarKey, { Icon: LucideIcon; className: string }> = {
  kelinci: { Icon: Rabbit, className: "bg-primary-100 text-primary-700" },
  kucing: { Icon: Cat, className: "bg-tertiary-100 text-tertiary-800" },
  anjing: { Icon: Dog, className: "bg-warning-soft text-warning-strong" },
  burung: { Icon: Bird, className: "bg-secondary-100 text-secondary-800" },
  ikan: { Icon: Fish, className: "bg-primary-200 text-primary-800" },
  "kura-kura": { Icon: Turtle, className: "bg-success-soft text-success-strong" },
  bintang: { Icon: Star, className: "bg-tertiary-200 text-tertiary-800" },
  bunga: { Icon: Flower2, className: "bg-danger-soft text-danger-strong" },
};

export function isChildAvatarKey(value: string | null | undefined): value is ChildAvatarKey {
  return typeof value === "string" && Object.hasOwn(AVATAR_STYLE, value);
}

/** Avatar anak: ilustrasi bawaan bila dipilih, selain itu huruf awal nama panggilan. */
export function ChildAvatar({
  avatarKey,
  nickname,
  size = "md",
  decorative = false,
}: {
  avatarKey?: string | null;
  nickname: string;
  size?: "md" | "lg";
  /** true bila nama avatar sudah tertulis di dekatnya (mis. di pilihan avatar). */
  decorative?: boolean;
}) {
  const box = size === "lg" ? "size-14" : "size-12";
  if (isChildAvatarKey(avatarKey)) {
    const { Icon, className } = AVATAR_STYLE[avatarKey];
    return (
      <span className={cn("flex shrink-0 items-center justify-center rounded-full", box, className)}>
        <Icon aria-hidden className={size === "lg" ? "size-8" : "size-7"} />
        {!decorative && <span className="sr-only">Avatar {CHILD_AVATARS[avatarKey]}</span>}
      </span>
    );
  }
  return (
    <span aria-hidden className={cn("flex shrink-0 items-center justify-center rounded-full bg-secondary-100 text-h3 font-bold text-secondary-800", box)}>
      {nickname[0]?.toUpperCase()}
    </span>
  );
}
