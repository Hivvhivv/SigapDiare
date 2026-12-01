import "server-only";

// Pengiriman email (saat ini hanya untuk reset password admin, AUTH-08).
// EMAIL_PROVIDER: "console" (bawaan di pengembangan: isi email ditulis ke terminal dev) | "resend".
// Di produksi, "console" tidak dipakai agar tautan rahasia tidak masuk ke log server.

type Email = { to: string; subject: string; text: string };

function provider() {
  const configured = process.env.EMAIL_PROVIDER?.trim().toLowerCase();
  if (configured) return configured;
  return process.env.NODE_ENV === "production" ? "none" : "console";
}

/** true bila email terkirim (atau ditulis ke terminal di pengembangan). */
export async function sendEmail(email: Email): Promise<boolean> {
  const kind = provider();

  if (kind === "console" && process.env.NODE_ENV !== "production") {
    console.info(`\n── EMAIL (mode console, tidak benar-benar dikirim) ──\nKepada: ${email.to}\nSubjek: ${email.subject}\n\n${email.text}\n──\n`);
    return true;
  }

  if (kind === "resend") {
    const { EMAIL_API_KEY, EMAIL_FROM } = process.env;
    if (!EMAIL_API_KEY || !EMAIL_FROM) {
      console.error("Email gagal: EMAIL_API_KEY/EMAIL_FROM belum diatur");
      return false;
    }
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${EMAIL_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: EMAIL_FROM, to: [email.to], subject: email.subject, text: email.text }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) console.error(`Email gagal (Resend status ${response.status})`);
      return response.ok;
    } catch {
      console.error("Email gagal: Resend tidak dapat dihubungi");
      return false;
    }
  }

  // Jangan tulis isi email (berisi tautan rahasia) ke log produksi.
  console.error(`Email tidak dikirim: EMAIL_PROVIDER "${kind}" tidak didukung di lingkungan ini`);
  return false;
}

/** Alamat website untuk tautan di email. Dari APP_URL, bukan dari header Host (mencegah host header injection). */
export function appUrl() {
  const url = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (url) return url;
  return process.env.NODE_ENV === "production" ? null : "http://localhost:3000";
}
