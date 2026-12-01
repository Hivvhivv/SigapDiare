// Ilustrasi bawaan untuk slot <Illustration> (DESIGN.md §8). Tergantikan otomatis bila file gambar dengan
// nama yang sama ditaruh di public/illustrations/. Aturan keselamatan: tanpa angka takaran, tanpa obat,
// tanpa simbol Palang Merah; adegan tanda bahaya menampilkan kepedulian, bukan rasa takut.
import { cn } from "@/lib/utils";
import { AdultHead, AdultTorso, Backdrop, CheckDot, Heart, INK, KidHead, Plant, SKIN, Sparkle } from "./parts";

type Props = { className?: string };

function Canvas({ className, children }: Props & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 320 240" aria-hidden className={cn("h-auto w-full", className)}>
      {children}
    </svg>
  );
}

function Drop({ x, y, s = 1, color = "#38bdf8" }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 -14 C6 -5 10 1 10 5 A10 10 0 0 1 -10 5 C-10 1 -6 -5 0 -14 Z"
      fill={color}
    />
  );
}

function Bulb({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-24 -14 l-7 -5 M24 -14 l7 -5 M0 -24 v-8" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" />
      <circle r="15" fill="#fde68a" />
      <rect x="-6" y="12" width="12" height="9" rx="2.5" fill="#94a3b8" />
    </g>
  );
}

function Pencil({ x, y, angle = 35 }: { x: number; y: number; angle?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <rect x="-7" y="-44" width="14" height="10" rx="3" fill="#f472b6" />
      <rect x="-7" y="-36" width="14" height="66" fill="#fb923c" />
      <path d="M-7 30 h14 l-7 14 Z" fill="#fde68a" />
      <path d="M-2.5 39 l2.5 5 l2.5 -5 Z" fill={INK} />
    </g>
  );
}

function Germ({ x, y, r, color, shade }: { x: number; y: number; r: number; color: string; shade: string }) {
  const bumps = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
  return (
    <g transform={`translate(${x} ${y})`}>
      {bumps.map((a) => (
        <circle key={a} cx={Math.cos(a) * r} cy={Math.sin(a) * r} r={r * 0.28} fill={color} />
      ))}
      <circle r={r} fill={color} />
      <circle cx={-r * 0.45} cy={-r * 0.45} r={r * 0.14} fill={shade} />
      <circle cx={r * 0.5} cy={r * 0.5} r={r * 0.1} fill={shade} />
      <g fill={INK}>
        <circle cx={-r * 0.3} cy={-r * 0.05} r={r * 0.11} />
        <circle cx={r * 0.3} cy={-r * 0.05} r={r * 0.11} />
      </g>
      <path d={`M${-r * 0.25} ${r * 0.28} q${r * 0.25} ${r * 0.22} ${r * 0.5} 0`} fill="none" stroke={INK} strokeWidth={Math.max(1.5, r * 0.08)} strokeLinecap="round" />
    </g>
  );
}

/** Bunda berkerudung menggendong si kecil di rumah. */
export function FamilyScene({ className }: Props) {
  return (
    <Canvas className={className}>
      <Backdrop fill="#e0f2fe" ground="#bae6fd" />
      <g transform="translate(58 50)">
        <rect width="60" height="54" rx="10" fill="#ffffff" />
        <rect x="6" y="6" width="22" height="19" rx="4" fill="#bae6fd" />
        <rect x="32" y="6" width="22" height="19" rx="4" fill="#bae6fd" />
        <rect x="6" y="29" width="22" height="19" rx="4" fill="#bae6fd" />
        <rect x="32" y="29" width="22" height="19" rx="4" fill="#bae6fd" />
      </g>
      <Plant x={68} y={226} />
      <AdultTorso x={156} y={92} color="#2563eb" />
      <AdultHead x={156} y={92} look={{ kind: "hijab", color: "#7dd3fc", shade: "#38bdf8" }} />
      <path d="M190 216 C186 190 194 170 212 168 C230 170 238 190 234 216 Z" fill="#fbbf24" />
      <KidHead x={212} y={146} skin="medium" />
      <path d="M198 180 C188 174 180 168 174 160" fill="none" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
      <circle cx="172" cy="158" r="5.5" fill={SKIN.medium.base} />
      <path d="M126 178 C130 214 180 226 228 206" fill="none" stroke="#1d4ed8" strokeWidth="16" strokeLinecap="round" />
      <circle cx="232" cy="204" r="9" fill={SKIN.light.base} />
      <Heart x={262} y={96} />
      <Sparkle x={246} y={58} s={0.8} />
      <Sparkle x={100} y={140} s={0.55} color="#38bdf8" />
      <circle cx="276" cy="170" r="6" fill="#fde68a" />
    </Canvas>
  );
}

/** Bunda membacakan buku untuk si kecil. */
export function ReadingScene({ className }: Props) {
  return (
    <Canvas className={className}>
      <Backdrop fill="#dbeafe" ground="#bfdbfe" />
      <Bulb x={258} y={66} />
      <Sparkle x={64} y={70} s={0.8} />
      <AdultTorso x={126} y={88} color="#f472b6" accent="#db2777" />
      <AdultHead x={126} y={88} skin="medium" look={{ kind: "bun", color: "#3b2a20" }} />
      <path d="M176 214 C174 186 184 168 202 166 C220 168 230 186 228 214 Z" fill="#2dd4bf" />
      <KidHead x={202} y={144} hair="#2f2420" />
      <g transform="translate(166 176)">
        <path d="M0 10 C-20 0 -46 0 -72 6 L-72 50 C-46 42 -20 42 0 54 C20 42 46 42 72 50 L72 6 C46 0 20 0 0 10 Z" fill="#3b82f6" />
        <path d="M0 6 C-20 -6 -46 -6 -66 2 L-66 44 C-46 36 -20 36 0 48 Z" fill="#ffffff" />
        <path d="M0 6 C20 -6 46 -6 66 2 L66 44 C46 36 20 36 0 48 Z" fill="#f8fafc" />
        <path d="M-54 12 h40 M-54 22 h40 M-54 32 h26 M14 12 h40 M14 22 h40" stroke="#bfdbfe" strokeWidth="4" strokeLinecap="round" />
        <Heart x={40} y={34} s={0.55} />
      </g>
      <circle cx="98" cy="206" r="9" fill={SKIN.medium.base} />
      <circle cx="234" cy="206" r="8" fill={SKIN.light.base} />
    </Canvas>
  );
}

/** Ayah memakai fitur di ponsel. */
export function PhoneScene({ className }: Props) {
  return (
    <Canvas className={className}>
      <Backdrop fill="#dcfce7" ground="#bbf7d0" />
      <Heart x={70} y={72} />
      <Sparkle x={64} y={150} s={0.7} color="#34d399" />
      <AdultTorso x={118} y={92} color="#10b981" accent="#047857" />
      <AdultHead x={118} y={92} skin="deep" look={{ kind: "short", color: "#1f1a17" }} />
      <g transform="rotate(-8 214 134)">
        <rect x="180" y="70" width="70" height="128" rx="14" fill="#1e3a8a" />
        <rect x="187" y="84" width="56" height="104" rx="6" fill="#ffffff" />
        <rect x="204" y="76" width="22" height="3" rx="1.5" fill="#3b82f6" />
        <rect x="194" y="92" width="42" height="14" rx="4" fill="#bfdbfe" />
        <CheckDot x={201} y={124} r={6} />
        <CheckDot x={201} y={146} r={6} />
        <CheckDot x={201} y={168} r={6} color="#cbd5e1" />
        <path d="M212 124 h22 M212 146 h22 M212 168 h16" stroke="#cbd5e1" strokeWidth="5" strokeLinecap="round" />
      </g>
      <path d="M150 214 C170 214 186 204 196 192" fill="none" stroke="#059669" strokeWidth="15" strokeLinecap="round" />
      <circle cx="198" cy="190" r="9" fill={SKIN.deep.base} />
      <g transform="translate(264 72)">
        <circle r="17" fill="#fbbf24" />
        <path d="M-7 5 h14 l-2.5 -3.5 v-5 a4.5 4.5 0 0 0 -9 0 v5 Z" fill="#ffffff" />
        <circle cy="8" r="2.2" fill="#ffffff" />
      </g>
    </Canvas>
  );
}

/** Bunda membawa si kecil yang lemas ke Puskesmas dengan raut peduli. */
export function ClinicScene({ className }: Props) {
  return (
    <Canvas className={className}>
      <Backdrop fill="#ffe4e6" ground="#fecdd3" />
      <g transform="translate(176 76)">
        <rect x="0" y="14" width="112" height="138" rx="8" fill="#ffffff" />
        <rect x="-6" y="0" width="124" height="26" rx="8" fill="#0d9488" />
        <text x="56" y="18" textAnchor="middle" fontSize="11" fontWeight="800" letterSpacing="1" fill="#ffffff">
          PUSKESMAS
        </text>
        <circle cx="56" cy="52" r="16" fill="#ccfbf1" />
        <path d="M52 42 h8 v6 h6 v8 h-6 v6 h-8 v-6 h-6 v-8 h6 Z" fill="#0d9488" />
        <rect x="12" y="78" width="26" height="22" rx="4" fill="#bae6fd" />
        <rect x="74" y="78" width="26" height="22" rx="4" fill="#bae6fd" />
        <rect x="40" y="106" width="32" height="46" rx="6" fill="#5eead4" />
        <circle cx="64" cy="130" r="2.5" fill="#0f766e" />
      </g>
      <path d="M30 128 h18 M24 144 h22 M32 160 h14" stroke="#fda4af" strokeWidth="5" strokeLinecap="round" />
      <AdultTorso x={104} y={96} color="#8b5cf6" />
      <AdultHead x={104} y={96} skin="medium" look={{ kind: "hijab", color: "#f9a8d4", shade: "#f472b6" }} face={{ mouth: "calm" }} />
      <path d="M112 216 C110 192 120 174 138 172 C156 174 164 192 162 216 Z" fill="#38bdf8" />
      <g transform="rotate(-14 136 152)">
        <KidHead x={136} y={152} closed mouth="calm" />
      </g>
      <path d="M74 192 C84 222 128 228 160 208" fill="none" stroke="#7c3aed" strokeWidth="15" strokeLinecap="round" />
      <circle cx="162" cy="206" r="8.5" fill={SKIN.medium.base} />
      <Heart x={168} y={120} s={0.6} />
    </Canvas>
  );
}

/** Papan catatan dengan grafik sederhana dan si kecil mengintip. */
export function ChartScene({ className }: Props) {
  return (
    <Canvas className={className}>
      <Backdrop fill="#fef3c7" ground="#fde68a" />
      <rect x="112" y="42" width="128" height="172" rx="14" fill="#d97706" />
      <rect x="124" y="58" width="104" height="144" rx="8" fill="#ffffff" />
      <rect x="148" y="32" width="56" height="24" rx="8" fill="#64748b" />
      <circle cx="176" cy="40" r="4" fill="#cbd5e1" />
      <rect x="136" y="70" width="60" height="8" rx="4" fill="#fcd34d" />
      <rect x="140" y="122" width="12" height="28" rx="3" fill="#93c5fd" />
      <rect x="158" y="106" width="12" height="44" rx="3" fill="#60a5fa" />
      <rect x="176" y="130" width="12" height="20" rx="3" fill="#93c5fd" />
      <rect x="194" y="114" width="12" height="36" rx="3" fill="#3b82f6" />
      <path d="M134 152 h84" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
      <path d="M136 170 h70 M136 186 h50" stroke="#e2e8f0" strokeWidth="6" strokeLinecap="round" />
      <Pencil x={262} y={150} />
      <path d="M52 228 C50 202 60 186 80 184 C100 186 110 202 108 228 Z" fill="#a78bfa" />
      <KidHead x={80} y={164} skin="deep" hair="#1f1a17" />
      <circle cx="112" cy="194" r="6" fill={SKIN.deep.base} />
      <Sparkle x={86} y={76} s={0.8} color="#f59e0b" />
      <Sparkle x={274} y={66} s={0.6} />
    </Canvas>
  );
}

/** Lembar kuis dengan pilihan yang dicentang dan lencana bintang. */
export function QuizScene({ className }: Props) {
  return (
    <Canvas className={className}>
      <Backdrop fill="#ede9fe" ground="#ddd6fe" />
      <Bulb x={66} y={98} />
      <rect x="98" y="46" width="124" height="164" rx="16" fill="#ffffff" />
      <path d="M98 80 V62 a16 16 0 0 1 16 -16 h92 a16 16 0 0 1 16 16 V80 Z" fill="#8b5cf6" />
      <text x="160" y="69" textAnchor="middle" fontSize="14" fontWeight="800" letterSpacing="2" fill="#ffffff">
        KUIS
      </text>
      <rect x="106" y="122" width="108" height="26" rx="13" fill="#dcfce7" />
      <circle cx="120" cy="102" r="8" fill="#ffffff" stroke="#c4b5fd" strokeWidth="3" />
      <CheckDot x={120} y={135} r={9} />
      <circle cx="120" cy="168" r="8" fill="#ffffff" stroke="#c4b5fd" strokeWidth="3" />
      <path d="M136 102 h62 M136 168 h50" stroke="#e2e8f0" strokeWidth="7" strokeLinecap="round" />
      <path d="M136 135 h66" stroke="#86efac" strokeWidth="7" strokeLinecap="round" />
      <path d="M118 192 h84" stroke="#ede9fe" strokeWidth="7" strokeLinecap="round" />
      <g transform="translate(240 66)">
        <circle r="22" fill="#fbbf24" />
        <path d="M0 -12 L3.5 -4 L12 -3.5 L5.5 2 L7.5 10.5 L0 6 L-7.5 10.5 L-5.5 2 L-12 -3.5 L-3.5 -4 Z" fill="#ffffff" />
      </g>
      <Pencil x={252} y={170} angle={28} />
      <Sparkle x={84} y={186} s={0.6} color="#a78bfa" />
    </Canvas>
  );
}

/** Bunda bertanya kepada bidan. */
export function ConsultScene({ className }: Props) {
  return (
    <Canvas className={className}>
      <Backdrop fill="#e0f2fe" ground="#bae6fd" />
      <path
        d="M40 14 h72 a14 14 0 0 1 14 14 v18 a14 14 0 0 1 -14 14 h-40 l-14 13 v-13 h-18 a14 14 0 0 1 -14 -14 v-18 a14 14 0 0 1 14 -14 Z"
        fill="#3b82f6"
      />
      <text x="76" y="47" textAnchor="middle" fontSize="24" fontWeight="800" fill="#ffffff">
        ?
      </text>
      <path
        d="M206 20 h72 a14 14 0 0 1 14 14 v18 a14 14 0 0 1 -14 14 h-18 v13 l-14 -13 h-40 a14 14 0 0 1 -14 -14 v-18 a14 14 0 0 1 14 -14 Z"
        fill="#14b8a6"
      />
      <g fill="#ffffff">
        <circle cx="226" cy="43" r="5" />
        <circle cx="242" cy="43" r="5" />
        <circle cx="258" cy="43" r="5" />
      </g>
      <AdultTorso x={96} y={118} color="#3b82f6" />
      <AdultHead x={96} y={118} skin="medium" look={{ kind: "hijab", color: "#fcd34d", shade: "#f59e0b" }} />
      <AdultTorso x={224} y={118} color="#14b8a6" accent="#0f766e" />
      <AdultHead x={224} y={118} look={{ kind: "hijab", color: "#ffffff", shade: "#e2e8f0" }} />
      <path d="M206 176 C204 202 214 212 224 212 C234 212 244 202 242 176" fill="none" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="224" cy="214" r="6" fill="#94a3b8" />
      <rect x="244" y="190" width="18" height="11" rx="2" fill="#ffffff" />
      <Heart x={160} y={128} s={0.8} />
    </Canvas>
  );
}

/** Kaca pembesar dan kuman lucu: penyebab diare digambarkan skematis. */
export function GermsScene({ className }: Props) {
  return (
    <Canvas className={className}>
      <Backdrop fill="#dbeafe" ground="#bfdbfe" />
      <rect x="-9" y="0" width="18" height="64" rx="9" fill="#1e40af" transform="translate(192 152) rotate(-45)" />
      <circle cx="150" cy="110" r="58" fill="#f0f9ff" stroke="#1e40af" strokeWidth="12" />
      <path d="M112 90 A42 42 0 0 1 132 68" fill="none" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" />
      <Germ x={152} y={114} r={26} color="#86efac" shade="#4ade80" />
      <Germ x={262} y={70} r={13} color="#f9a8d4" shade="#f472b6" />
      <Germ x={60} y={172} r={11} color="#fde68a" shade="#fbbf24" />
      <Germ x={274} y={176} r={9} color="#c4b5fd" shade="#a78bfa" />
      <Drop x={66} y={78} color="#60a5fa" />
      <Sparkle x={236} y={124} s={0.55} color="#38bdf8" />
    </Canvas>
  );
}

/** Mencuci tangan dengan sabun di air mengalir. */
export function HandwashScene({ className }: Props) {
  const skin = SKIN.medium;
  return (
    <Canvas className={className}>
      <Backdrop fill="#ccfbf1" ground="#99f6e4" />
      <rect x="104" y="30" width="28" height="10" rx="5" fill="#64748b" />
      <rect x="114" y="36" width="8" height="12" fill="#64748b" />
      <path d="M66 54 H158 a14 14 0 0 1 14 14 V80" fill="none" stroke="#94a3b8" strokeWidth="16" strokeLinecap="round" />
      <path d="M170 92 C167 110 174 122 170 138" fill="none" stroke="#7dd3fc" strokeWidth="8" strokeLinecap="round" />
      <path d="M180 94 C183 112 177 122 181 136" fill="none" stroke="#bae6fd" strokeWidth="5" strokeLinecap="round" />
      <rect x="80" y="192" width="180" height="12" rx="6" fill="#e2e8f0" />
      <path d="M86 202 H254 C250 222 226 232 170 232 C114 232 90 222 86 202 Z" fill="#ffffff" />
      <g transform="rotate(26 154 168)">
        <rect x="138" y="130" width="32" height="60" rx="16" fill={skin.base} />
        <ellipse cx="168" cy="152" rx="5.5" ry="11" fill={skin.shade} />
        <rect x="134" y="176" width="40" height="24" rx="8" fill="#f472b6" />
      </g>
      <g transform="rotate(-26 186 168)">
        <rect x="170" y="130" width="32" height="60" rx="16" fill={skin.base} />
        <ellipse cx="172" cy="152" rx="5.5" ry="11" fill={skin.shade} />
        <rect x="166" y="176" width="40" height="24" rx="8" fill="#f472b6" />
      </g>
      <g fill="#ffffff" fillOpacity="0.85" stroke="#5eead4" strokeWidth="2">
        <circle cx="128" cy="114" r="10" />
        <circle cx="212" cy="116" r="8" />
        <circle cx="228" cy="150" r="12" />
        <circle cx="116" cy="152" r="7" />
        <circle cx="198" cy="92" r="5" />
      </g>
      <g transform="translate(236 182)">
        <rect x="-22" y="-12" width="44" height="22" rx="11" fill="#f9a8d4" />
        <ellipse cx="-6" cy="-5" rx="9" ry="3" fill="#fbcfe8" />
      </g>
      <Sparkle x={66} y={112} s={0.7} color="#2dd4bf" />
      <Sparkle x={262} y={74} s={0.8} />
    </Canvas>
  );
}

/** Bunda memberi minum si kecil dengan cangkir dan sendok (tanpa takaran). */
export function FeedingScene({ className }: Props) {
  return (
    <Canvas className={className}>
      <Backdrop fill="#d1fae5" ground="#a7f3d0" />
      <Heart x={68} y={74} />
      <Drop x={258} y={74} />
      <Drop x={280} y={104} s={0.7} color="#7dd3fc" />
      <AdultTorso x={116} y={88} color="#0ea5e9" />
      <AdultHead x={116} y={88} look={{ kind: "hijab", color: "#6ee7b7", shade: "#34d399" }} />
      <path d="M172 216 C170 190 180 172 198 170 C216 172 226 190 224 216 Z" fill="#fbbf24" />
      <KidHead x={200} y={148} mouth="open" skin="deep" hair="#1f1a17" />
      <path d="M84 182 C94 208 120 212 138 200" fill="none" stroke="#0284c7" strokeWidth="14" strokeLinecap="round" />
      <g transform="translate(150 188)">
        <path d="M-15 -18 h30 l-3 32 h-24 Z" fill="#ffffff" />
        <path d="M-13 -6 h26 l-2 19 h-22 Z" fill="#bae6fd" />
        <path d="M15 -12 a8 8 0 0 1 0 15" fill="none" stroke="#ffffff" strokeWidth="4" />
      </g>
      <circle cx="138" cy="198" r="9" fill={SKIN.light.base} />
      <path d="M146 212 C158 198 166 184 174 170" fill="none" stroke="#0284c7" strokeWidth="13" strokeLinecap="round" />
      <circle cx="176" cy="167" r="8" fill={SKIN.light.base} />
      <path d="M180 164 L188 158" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="191" cy="156" rx="5" ry="3.5" fill="#cbd5e1" />
    </Canvas>
  );
}

/** Jam weker, kalender, dan notifikasi. */
export function ReminderScene({ className }: Props) {
  return (
    <Canvas className={className}>
      <Backdrop fill="#fef9c3" ground="#fde68a" />
      <g transform="rotate(-10 72 172)">
        <rect x="34" y="132" width="76" height="80" rx="10" fill="#ffffff" />
        <path d="M34 152 V142 a10 10 0 0 1 10 -10 h56 a10 10 0 0 1 10 10 V152 Z" fill="#fb7185" />
        <g fill="#e2e8f0">
          <rect x="44" y="162" width="12" height="10" rx="2" />
          <rect x="60" y="162" width="12" height="10" rx="2" />
          <rect x="76" y="162" width="12" height="10" rx="2" />
          <rect x="44" y="178" width="12" height="10" rx="2" />
          <rect x="60" y="178" width="12" height="10" rx="2" />
        </g>
        <CheckDot x={94} y={186} r={8} />
      </g>
      <path d="M134 168 L122 194 M186 168 L198 194" stroke="#d97706" strokeWidth="8" strokeLinecap="round" />
      <circle cx="126" cy="66" r="16" fill="#f59e0b" />
      <circle cx="194" cy="66" r="16" fill="#f59e0b" />
      <circle cx="160" cy="118" r="56" fill="#fbbf24" />
      <circle cx="160" cy="118" r="44" fill="#ffffff" />
      <path d="M160 80 v7 M160 149 v7 M122 118 h7 M191 118 h7" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
      <path d="M160 118 V92 M160 118 L180 128" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <circle cx="160" cy="118" r="5" fill="#f59e0b" />
      <path d="M90 92 q-9 14 0 28 M232 92 q9 14 0 28" fill="none" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
      <g transform="translate(244 180)">
        <rect x="-36" y="-17" width="72" height="34" rx="17" fill="#ffffff" />
        <CheckDot x={-18} y={0} r={8} />
        <rect x="-5" y="-4" width="30" height="8" rx="4" fill="#e2e8f0" />
      </g>
      <Sparkle x={264} y={64} s={0.7} color="#fb7185" />
    </Canvas>
  );
}

/** Rumah bersih dan daftar kebiasaan yang dicentang. */
export function ChecklistScene({ className }: Props) {
  return (
    <Canvas className={className}>
      <Backdrop fill="#dcfce7" ground="#bbf7d0" />
      <g transform="translate(44 112)">
        <rect x="0" y="34" width="76" height="80" rx="6" fill="#ffffff" />
        <path d="M-10 42 L38 0 L86 42 Z" fill="#34d399" />
        <rect x="28" y="70" width="20" height="44" rx="4" fill="#a7f3d0" />
        <rect x="8" y="50" width="14" height="14" rx="2" fill="#bae6fd" />
        <rect x="54" y="50" width="14" height="14" rx="2" fill="#bae6fd" />
      </g>
      <rect x="142" y="48" width="124" height="160" rx="16" fill="#ffffff" />
      <rect x="158" y="64" width="60" height="9" rx="4.5" fill="#86efac" />
      <CheckDot x={166} y={98} r={10} />
      <CheckDot x={166} y={134} r={10} />
      <circle cx="166" cy="170" r="9" fill="#ffffff" stroke="#cbd5e1" strokeWidth="3" />
      <path d="M184 98 h62 M184 134 h56 M184 170 h44" stroke="#e2e8f0" strokeWidth="7" strokeLinecap="round" />
      <g fill="#ffffff" fillOpacity="0.9" stroke="#86efac" strokeWidth="2">
        <circle cx="112" cy="84" r="9" />
        <circle cx="128" cy="62" r="5" />
      </g>
      <Sparkle x={62} y={84} s={0.8} />
      <Sparkle x={280} y={180} s={0.6} color="#34d399" />
    </Canvas>
  );
}

/** Gelas minum bergaris (tanpa angka), sendok, dan kartu info. */
export function MeasureScene({ className }: Props) {
  return (
    <Canvas className={className}>
      <Backdrop fill="#cffafe" ground="#a5f3fc" />
      <path d="M110 68 H190 L179 208 H121 Z" fill="#ffffff" />
      <path d="M115 124 H185 L179 208 H121 Z" fill="#7dd3fc" />
      <ellipse cx="150" cy="124" rx="35" ry="5" fill="#bae6fd" />
      <path d="M110 68 H190 L179 208 H121 Z" fill="none" stroke="#67e8f9" strokeWidth="4" strokeLinejoin="round" />
      <path d="M178 92 h-12 M176 112 h-8 M174 132 h-12 M172 152 h-8 M170 172 h-12" stroke="#0891b2" strokeWidth="3" strokeLinecap="round" />
      <g transform="rotate(-28 228 168)">
        <rect x="223" y="118" width="10" height="76" rx="5" fill="#94a3b8" />
        <ellipse cx="228" cy="110" rx="15" ry="19" fill="#cbd5e1" />
      </g>
      <g transform="translate(238 62)">
        <rect x="-26" y="-22" width="52" height="44" rx="12" fill="#0891b2" />
        <circle cy="-10" r="3.5" fill="#ffffff" />
        <rect x="-3" y="-3" width="6" height="16" rx="3" fill="#ffffff" />
      </g>
      <Drop x={76} y={92} />
      <Drop x={88} y={128} s={0.6} color="#67e8f9" />
      <Sparkle x={70} y={178} s={0.7} />
    </Canvas>
  );
}

/** Bunda melambai sambil memegang ponsel berisi kode akses (titik, bukan angka). */
export function WelcomeScene({ className }: Props) {
  return (
    <Canvas className={className}>
      <Backdrop fill="#dbeafe" ground="#bfdbfe" />
      <path d="M62 84 q-7 11 0 22 M50 76 q-10 19 0 38" fill="none" stroke="#93c5fd" strokeWidth="4" strokeLinecap="round" />
      <AdultTorso x={140} y={96} color="#38bdf8" />
      <path d="M102 184 C88 164 82 134 84 110" fill="none" stroke="#0ea5e9" strokeWidth="14" strokeLinecap="round" />
      <circle cx="84" cy="100" r="10" fill={SKIN.medium.base} />
      <AdultHead x={140} y={96} skin="medium" look={{ kind: "hijab", color: "#c4b5fd", shade: "#a78bfa" }} />
      <g transform="rotate(8 210 166)">
        <rect x="184" y="118" width="54" height="94" rx="10" fill="#1e3a8a" />
        <rect x="190" y="128" width="42" height="74" rx="5" fill="#ffffff" />
        <rect x="205" y="140" width="12" height="10" rx="2" fill="#fbbf24" />
        <path d="M207 140 v-4 a4 4 0 0 1 8 0 v4" fill="none" stroke="#fbbf24" strokeWidth="2.5" />
        <g fill="#2563eb">
          <circle cx="199" cy="162" r="3" />
          <circle cx="207" cy="162" r="3" />
          <circle cx="215" cy="162" r="3" />
          <circle cx="223" cy="162" r="3" />
        </g>
        <rect x="196" y="176" width="30" height="10" rx="5" fill="#3b82f6" />
      </g>
      <path d="M160 214 C172 212 182 206 190 198" fill="none" stroke="#0ea5e9" strokeWidth="14" strokeLinecap="round" />
      <circle cx="191" cy="197" r="9" fill={SKIN.medium.base} />
      <Heart x={262} y={84} />
      <Sparkle x={240} y={52} s={0.7} />
      <Sparkle x={276} y={150} s={0.5} color="#38bdf8" />
    </Canvas>
  );
}
