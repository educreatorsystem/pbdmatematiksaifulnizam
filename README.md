# Sistem Analisa PBD Matematik dengan Google Sheet

Repo ini mengandungi fail sistem PBD Matematik yang menggunakan Google Apps Script sebagai web app dan Google Sheet sebagai pangkalan data.

> Nota penting: Jika publish terus melalui GitHub Pages, sistem hanya boleh berjalan sebagai halaman statik dan tidak boleh menggunakan `google.script.run`. Untuk simpan data ke Google Sheet, publish/deploy mesti dibuat melalui Google Apps Script Web App. GitHub sesuai digunakan untuk simpan source code dan backup.

## Fail

- `Code.gs` - backend Apps Script untuk baca/simpan/kemas kini/padam rekod dalam Google Sheet.
- `Index.html` - antaramuka sistem.
- `appsscript.json` - manifest projek Apps Script.
- `.gitignore` - fail yang tidak perlu dimasukkan ke GitHub.
- `README.md` - panduan pemasangan.

## Cara Masukkan ke GitHub

1. Cipta repository baharu di GitHub.
2. Muat naik fail berikut:
   - `Code.gs`
   - `Index.html`
   - `appsscript.json`
   - `.gitignore`
   - `README.md`
3. Commit perubahan.

GitHub repository ini bertindak sebagai tempat simpan fail projek. Untuk sistem sebenar yang menyimpan data ke Google Sheet, ikut langkah deploy Apps Script di bawah.

## Cara Deploy Apps Script

1. Buka <https://script.google.com> dan cipta projek baharu.
2. Tampal kandungan `Code.gs` ke fail `Code.gs`.
3. Cipta fail HTML bernama `Index`, kemudian tampal kandungan `Index.html`.
4. Buka `Project Settings`, tick `Show appsscript.json manifest file in editor`.
5. Tampal kandungan `appsscript.json` ke fail manifest.
6. Tekan `Run` pada fungsi `setupPbdSpreadsheet` sekali untuk beri kebenaran akses Google Sheet.
7. Buka `Executions` atau `Logs` untuk salin URL Google Sheet yang dijana.
8. Pergi ke `Deploy > New deployment > Web app`.
9. Tetapkan:
   - Execute as: `Me`
   - Who has access: ikut keperluan sekolah, contohnya `Anyone with the link` atau akaun organisasi.
10. Klik `Deploy` dan buka URL web app.

## Cara Publish

Gunakan URL Web App daripada Google Apps Script sebagai pautan sistem. Contohnya:

```text
https://script.google.com/macros/s/AKfycb.../exec
```

Jika mahu paparkan pautan itu dalam GitHub Pages, buat halaman ringkas yang redirect ke URL Apps Script Web App. Namun sistem utama masih perlu berjalan di Apps Script supaya data boleh disimpan ke Google Sheet.

## Struktur Google Sheet

Sistem akan cipta dua helaian secara automatik:

- `Rekod`: semua data murid dan keputusan.
- `Pilihan`: senarai pilihan untuk `tahun`, `kelas`, dan `nama_murid`.

Untuk tambah pilihan tahun/kelas/nama murid secara manual, tambah baris dalam tab `Pilihan`:

| type | value |
| --- | --- |
| tahun | 2026 |
| kelas | 4 Bestari |
| nama_murid | NAMA MURID |

Apabila rekod baharu disimpan, sistem juga akan menambah tahun, kelas, dan nama murid itu ke tab `Pilihan` jika belum wujud.
