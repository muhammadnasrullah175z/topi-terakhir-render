# topi-terakhir-render

Repo publik khusus render untuk channel **Topi Terakhir**. Isinya hanya yang dibutuhkan Remotion
untuk merender satu episode; riset, naskah, rencana, referensi, dan aturan produksi ada di repo privat.

- `episodes/<slug>/`: diekspor dari repo privat saat mode CHECK (`src/`, `public/`, `package*.json`, config).
- `.github/workflows/render.yml`: render paralel 1080×1920, 30 fps (plan → sampai 20 job → merge). Hanya jalan manual.
- `scripts/guard_public.py`: job gagal kalau ada file di luar daftar izin, video, atau pola kunci API.

Jangan commit rahasia, video referensi, atau dokumen riset ke repo ini.
