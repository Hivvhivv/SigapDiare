// Potongan ilustrasi yang dipakai ulang oleh scenes.tsx: kepala tokoh, badan, dan hiasan kecil.
// Semua koordinat relatif terhadap titik (x, y) yang diberikan; gaya flat, tanpa garis tepi hitam.

export const SKIN = {
  light: { base: "#f7d2b4", shade: "#e9b48f" },
  medium: { base: "#e3a97f", shade: "#cc8c62" },
  deep: { base: "#b5774f", shade: "#985f3d" },
} as const;

export type Skin = keyof typeof SKIN;

export const INK = "#3a2a22";

type FaceProps = { gap?: number; eyeY?: number; r?: number; closed?: boolean; mouth?: "smile" | "calm" | "open" };

/** Mata, mulut, dan pipi merona. */
export function Face({ gap = 8, eyeY = 2, r = 2.6, closed = false, mouth = "smile" }: FaceProps) {
  const mouthY = eyeY + gap + 1;
  return (
    <g>
      {closed ? (
        <path
          d={`M${-gap - 3} ${eyeY} q3 2.5 6 0 M${gap - 3} ${eyeY} q3 2.5 6 0`}
          fill="none"
          stroke={INK}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ) : (
        <g fill={INK}>
          <circle cx={-gap} cy={eyeY} r={r} />
          <circle cx={gap} cy={eyeY} r={r} />
          <circle cx={-gap + 0.9} cy={eyeY - 0.9} r={r * 0.32} fill="#ffffff" />
          <circle cx={gap + 0.9} cy={eyeY - 0.9} r={r * 0.32} fill="#ffffff" />
        </g>
      )}
      {mouth === "open" ? (
        <path d={`M${-gap * 0.6} ${mouthY} q${gap * 0.6} ${gap * 0.9} ${gap * 1.2} 0 Z`} fill="#b4534b" />
      ) : (
        <path
          d={`M${-gap * 0.7} ${mouthY} q${gap * 0.7} ${mouth === "smile" ? gap * 0.7 : gap * 0.25} ${gap * 1.4} 0`}
          fill="none"
          stroke={INK}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      )}
      <circle cx={-gap * 1.7} cy={mouthY - 1} r={gap * 0.5} fill="#f9a8a8" opacity="0.6" />
      <circle cx={gap * 1.7} cy={mouthY - 1} r={gap * 0.5} fill="#f9a8a8" opacity="0.6" />
    </g>
  );
}

type AdultLook = { kind: "hijab"; color: string; shade: string } | { kind: "bun" | "short"; color: string };

/** Kepala orang dewasa berpusat di (x, y). Kerudung menutup leher hingga bahu. */
export function AdultHead({ x, y, skin = "light", look, face }: { x: number; y: number; skin?: Skin; look: AdultLook; face?: FaceProps }) {
  const tone = SKIN[skin];
  return (
    <g transform={`translate(${x} ${y})`}>
      {look.kind === "hijab" ? (
        <>
          <path d="M-34 0 C-34 -28 -18 -40 0 -40 C18 -40 34 -28 34 0 C34 24 36 42 32 60 L-32 60 C-36 42 -34 24 -34 0 Z" fill={look.color} />
          <ellipse cx="0" cy="3" rx="22" ry="24" fill={tone.base} />
          <path d="M-23 -2 C-22 -24 22 -24 23 -2 C15 -15 -15 -15 -23 -2 Z" fill={look.shade} />
        </>
      ) : (
        <>
          <rect x="-8" y="16" width="16" height="36" rx="6" fill={tone.shade} />
          {look.kind === "bun" && (
            <>
              <circle cx="15" cy="-27" r="11" fill={look.color} />
              <path d="M-27 6 C-29 -22 -12 -31 0 -31 C14 -31 29 -22 27 6 C25 18 22 26 18 30 L-18 30 C-22 26 -25 18 -27 6 Z" fill={look.color} />
            </>
          )}
          <ellipse cx="-22" cy="5" rx="5" ry="7" fill={tone.shade} />
          <ellipse cx="22" cy="5" rx="5" ry="7" fill={tone.shade} />
          <ellipse cx="0" cy="2" rx="22" ry="24" fill={tone.base} />
          <path d="M-23 -1 C-25 -22 -10 -28 2 -27 C16 -27 26 -18 23 -1 C18 -12 8 -16 -4 -14 C-12 -13 -18 -8 -23 -1 Z" fill={look.color} />
        </>
      )}
      <Face {...face} />
    </g>
  );
}

/** Badan orang dewasa (bahu ke bawah) untuk kepala di (x, y). Gambar sebelum kepala. */
export function AdultTorso({ x, y, color, accent }: { x: number; y: number; color: string; accent?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-48 180 L-48 100 C-48 70 -30 50 0 50 C30 50 48 70 48 100 L48 180 Z" fill={color} />
      {accent && <path d="M-14 54 L0 74 L14 54" fill="none" stroke={accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  );
}

/** Kepala balita berpusat di (x, y). */
export function KidHead({
  x,
  y,
  skin = "light",
  hair = "#5b3a24",
  closed,
  mouth,
}: {
  x: number;
  y: number;
  skin?: Skin;
  hair?: string;
  closed?: boolean;
  mouth?: FaceProps["mouth"];
}) {
  const tone = SKIN[skin];
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="-16" cy="3" rx="4" ry="5" fill={tone.shade} />
      <ellipse cx="16" cy="3" rx="4" ry="5" fill={tone.shade} />
      <circle r="17" fill={tone.base} />
      <path d="M-17 -2 C-17 -14 -8 -19 1 -19 C11 -19 18 -12 17 -2 C12 -9 4 -11 -3 -10 C-9 -9 -14 -6 -17 -2 Z" fill={hair} />
      <path d="M1 -18 C-1 -25 5 -27 6 -22" fill="none" stroke={hair} strokeWidth="3" strokeLinecap="round" />
      <Face gap={6} eyeY={3} r={2.2} closed={closed} mouth={mouth} />
    </g>
  );
}

/** Lingkaran latar + bayangan tanah. */
export function Backdrop({ fill, ground }: { fill: string; ground?: string }) {
  return (
    <g>
      <circle cx="160" cy="122" r="102" fill={fill} />
      <ellipse cx="160" cy="228" rx="118" ry="9" fill={ground ?? fill} />
    </g>
  );
}

export function Sparkle({ x, y, s = 1, color = "#fbbf24" }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 -12 C1.5 -4 4 -1.5 12 0 C4 1.5 1.5 4 0 12 C-1.5 4 -4 1.5 -12 0 C-4 -1.5 -1.5 -4 0 -12 Z"
      fill={color}
    />
  );
}

export function Heart({ x, y, s = 1, color = "#fb7185" }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 6 C-12 -2 -14 -10 -8 -14 C-4 -17 0 -14 0 -10 C0 -14 4 -17 8 -14 C14 -10 12 -2 0 6 Z"
      fill={color}
    />
  );
}

/** Tanda centang dalam bulatan. */
export function CheckDot({ x, y, r = 9, color = "#16a34a" }: { x: number; y: number; r?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill={color} />
      <path
        d={`M${-r * 0.45} 0 l${r * 0.3} ${r * 0.32} l${r * 0.55} ${-r * 0.6}`}
        fill="none"
        stroke="#ffffff"
        strokeWidth={r * 0.28}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

/** Tanaman dalam pot dengan dasar pot di (x, y). */
export function Plant({ x, y, pot = "#f59e0b" }: { x: number; y: number; pot?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="-8" cy="-40" rx="7" ry="16" fill="#34d399" transform="rotate(-24 -8 -40)" />
      <ellipse cx="9" cy="-42" rx="7" ry="17" fill="#10b981" transform="rotate(22 9 -42)" />
      <ellipse cx="0" cy="-50" rx="6" ry="15" fill="#6ee7b7" />
      <path d="M-14 -26 H14 L10 0 H-10 Z" fill={pot} />
    </g>
  );
}
