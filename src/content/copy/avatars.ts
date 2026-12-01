// Avatar bawaan profil anak (CHILD-05). Ikonnya di src/components/child/child-avatar.tsx.
export const CHILD_AVATARS = {
  kelinci: "Kelinci",
  kucing: "Kucing",
  anjing: "Anjing",
  burung: "Burung",
  ikan: "Ikan",
  "kura-kura": "Kura-kura",
  bintang: "Bintang",
  bunga: "Bunga",
} as const;

export type ChildAvatarKey = keyof typeof CHILD_AVATARS;
export const CHILD_AVATAR_KEYS = Object.keys(CHILD_AVATARS) as ChildAvatarKey[];
