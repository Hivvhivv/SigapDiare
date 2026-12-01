// Teks reset password admin lewat email (AUTH-08).

export const RESET_COPY = {
  requestTitle: "Lupa Password Admin",
  requestIntro: "Masukkan email akun admin. Bila terdaftar, kami kirimkan tautan untuk mengatur ulang password.",
  requestSubmit: "Kirim Tautan",
  // Selalu sama, terdaftar atau tidak, agar email admin tidak dapat ditebak.
  requestSent:
    "Bila email tersebut terdaftar sebagai admin aktif, tautan atur ulang password sudah dikirim. Periksa kotak masuk (dan folder spam). Tautan berlaku 30 menit.",
  setTitle: "Atur Password Baru",
  setIntro: "Buat password baru untuk akun admin Anda. Setelah disimpan, semua sesi login lama akan dikeluarkan.",
  setSubmit: "Simpan Password Baru",
  invalidLink: "Tautan ini tidak berlaku lagi (sudah dipakai atau lebih dari 30 menit). Minta tautan baru.",
  done: "Password berhasil diatur ulang. Silakan masuk dengan password baru.",
  forgotLink: "Lupa password?",
  backToLogin: "Kembali ke Login Admin",
  emailSubject: "Atur ulang password Admin SIGAP DIARE",
  emailBody: (name: string, link: string) =>
    `Halo ${name},\n\n` +
    "Ada permintaan untuk mengatur ulang password akun admin SIGAP DIARE Anda. Buka tautan berikut dalam 30 menit:\n\n" +
    `${link}\n\n` +
    "Tautan hanya bisa dipakai sekali. Bila Anda tidak memintanya, abaikan email ini; password Anda tidak berubah.\n\n" +
    "— SIGAP DIARE",
};
