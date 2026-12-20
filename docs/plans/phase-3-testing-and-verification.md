# Fase 3 — Pengujian, Verifikasi Atlas DB, & Deliverable Soal 7

[← Fase 2](./phase-2-recipes-module.md) | [Index](./README.md)

## Tujuan Fase

1. Membuktikan kebenaran tiap layer secara terisolasi lewat unit test Vitest.
2. Membuktikan kontrak HTTP, validasi DTO, penanganan `409 Conflict`, dan persistensi MongoDB lewat e2e test Supertest.
3. Menjalankan verifikasi end-to-end terhadap server nyata dan memverifikasi data pada MongoDB Atlas (`recipes_db.recipes`) menggunakan MCP `mongodb`.
4. Menyediakan deliverable non-kode untuk 3 pertanyaan analisis (`SPEC.md` Bagian 8 / Soal 7).

---

## Daftar File yang Dibuat

| Aksi | File | Ringkasan |
| :--- | :--- | :--- |
| **NEW** | `src/recipes/recipes.repository.spec.ts` | Unit test `RecipesRepository` dengan mock Mongoose `Model` (`vi.fn()`). |
| **NEW** | `src/recipes/recipes.service.spec.ts` | Unit test `RecipesService`: delegasi ke repository, mapping duplicate key `11000` → `ConflictException`, dan rethrow error non-duplikat. |
| **NEW** | `src/recipes/recipes.controller.spec.ts` | Unit test `RecipesController`: delegasi `create()` dan `findAll()` ke `RecipesService`. |
| **NEW** | `test/recipes.e2e-spec.ts` | E2E test Supertest untuk seluruh skenario kontrak REST API `SPEC.md` Bagian 7. |
| **NEW** | `docs/QUIZ_ANALYSIS.md` | Jawaban tertulis singkat untuk 3 pertanyaan analisis pada `SPEC.md` Bagian 8 (Soal 7). |

---

## Urutan Pengerjaan & Checklist Tugas

### 3.1 Unit Tests (`src/recipes/*.spec.ts`)
Ikuti konvensi `.agents/skills/nestjs-testing` (Vitest `globals: true`, `vi.fn()`, import relatif `.js`):

- [ ] **`src/recipes/recipes.repository.spec.ts`**
  - Stub `@InjectModel(Recipe.name)` menggunakan token `getModelToken(Recipe.name)` dari `@nestjs/mongoose`.
  - Uji `create(dto)` memanggil `recipeModel.create(dto)` dan mengembalikan dokumen hasil simpan.
  - Uji `findAll()` memanggil `recipeModel.find().exec()` dan mengembalikan array dokumen.
- [ ] **`src/recipes/recipes.service.spec.ts`**
  - Stub `RecipesRepository` dengan `{ create: vi.fn(), findAll: vi.fn() }`.
  - Uji `create(dto)` mendelegasikan ke `recipesRepository.create(dto)` dan mengembalikan hasilnya.
  - Uji `create(dto)` melempar `ConflictException` saat repository menolak dengan error `{ code: 11000 }`.
  - Uji `create(dto)` melempar ulang error asli saat terjadi error selain `11000`.
  - Uji `findAll()` mendelegasikan ke `recipesRepository.findAll()`.
- [ ] **`src/recipes/recipes.controller.spec.ts`**
  - Stub `RecipesService` dengan `{ create: vi.fn(), findAll: vi.fn() }`.
  - Uji `create(dto)` meneruskan DTO ke `recipesService.create(dto)`.
  - Uji `findAll()` memanggil `recipesService.findAll()`.

### 3.2 E2E Tests (`test/recipes.e2e-spec.ts`)
> **Catatan dari `.agents/skills/nestjs-testing`:** Testing app tidak menjalankan `src/main.ts`, sehingga `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`) **wajib** dipasang pada `app` di `beforeAll` agar perilaku validasi identik dengan runtime produksi.

- [ ] Gunakan database terisolasi untuk e2e (set `process.env.MONGODB_DB_NAME = 'recipes_db_e2e_test'` sebelum import dinamis `AppModule` atau drop database/collection e2e pada `beforeAll`/`afterAll` agar tidak mengotori data nyata di `recipes_db`).
- [ ] Pastikan `await app.close()` selalu dipanggil di `afterAll` (menutup koneksi Mongoose & mencegah hang).
- [ ] Skenario yang diuji di `test/recipes.e2e-spec.ts`:
  1. `GET /recipes` saat collection kosong → **`200 OK`**, body `[]`.
  2. **Skenario 1 (Create Valid):** `POST /recipes` dengan payload:
     ```json
     {
       "name": "Nasi Goreng",
       "code": "RCP-001",
       "duration": 20,
       "servings": 2,
       "category": "Masakan"
     }
     ```
     → **`201 Created`**, body memuat `_id`, `name: "Nasi Goreng"`, `code: "RCP-001"`, `duration: 20`, `servings: 2`, `category: "Masakan"`, `isPublished: true`, `createdAt`, `updatedAt`.
  3. **Skenario 2 (Find All):** `GET /recipes` setelah create → **`200 OK`**, body array berisi 1 dokumen dengan `code: "RCP-001"`.
  4. **Skenario 3a (Validasi `servings: -5`):** `POST /recipes` dengan `servings: -5` → **`400 Bad Request`**.
  5. **Skenario 3b (Field wajib hilang):** `POST /recipes` tanpa `name` atau tanpa `category` → **`400 Bad Request`**.
  6. **Skenario 3c (Format `code` salah):** `POST /recipes` dengan `code: "RCP-1"` atau `code: "ABC-001"` → **`400 Bad Request`**.
  7. **Skenario 3d (Field non-whitelist):** `POST /recipes` menyertakan properti asing (mis. `"unknownField": "x"`) → **`400 Bad Request`**.
  8. **Skenario Duplikat:** `POST /recipes` kedua dengan `code: "RCP-001"` → **`409 Conflict`**.
  9. **Field opsional valid:** `POST /recipes` dengan `instructions` & `isPublished: false` (`code: "RCP-002"`) → **`201 Created`** dengan `isPublished: false`.

### 3.3 Verifikasi Live Server & MongoDB Atlas (`SPEC.md` Bagian 7 Skenario 1–4)
- [ ] Jalankan aplikasi secara nyata (`npm run start:prod` setelah `npm run build`, catat PID proses).
- [ ] Kirim HTTP request ke `http://localhost:3000`:
  - `POST /recipes` dengan payload valid `Nasi Goreng` (`RCP-001`) → cek status `201`.
  - `GET /recipes` → cek status `200` dan data muncul.
  - `POST /recipes` dengan `servings: -5` → cek status `400`.
- [ ] Verifikasi langsung di MongoDB Atlas menggunakan MCP **`mongodb`**:
  - `list-collections` pada `database: "recipes_db"` → pastikan collection `recipes` ada.
  - `find` pada `database: "recipes_db"`, `collection: "recipes"` → pastikan dokumen `Nasi Goreng` (`RCP-001`, `isPublished: true`, `createdAt`, `updatedAt`) tersimpan persis seperti yang akan tampil di MongoDB Compass.
- [ ] Hentikan proses server secara bersih menggunakan PID-nya (sesuai aturan `.agents/skills/nestjs`: jangan gunakan kill generik yang mengenai proses proyek lain).

### 3.4 Deliverable Non-Kode (`docs/QUIZ_ANALYSIS.md` — Soal 7)
- [ ] Buat `docs/QUIZ_ANALYSIS.md` berisi jawaban ringkas, teknis, dan merujuk ke file aktual di proyek untuk 3 pertanyaan:
  1. Bagaimana Dependency Injection bekerja dari `RecipesController` hingga `RecipesRepository` (termasuk peran `@Injectable()`, `@InjectModel()`, `RecipesModule`, dan IoC Container NestJS).
  2. Apa akibat jika `RecipesRepository` tidak didaftarkan dalam `providers` di `RecipesModule` (startup gagal dengan `UnknownDependenciesException: Nest can't resolve dependencies of the RecipesService (?)`).
  3. Mengapa query database sebaiknya tidak berada langsung di Controller (Separation of Concerns, testability tanpa database, reusability lintas consumer seperti CLI/queue, serta konsistensi pemetaan error domain).

---

## Langkah Verifikasi Akhir Fase 3

Jalankan seluruh rangkaian pemeriksaan berikut dan pastikan semuanya lulus:

```powershell
npx tsc --noEmit
npm run build
npm run lint
npm run format:check
npm test
npm run test:e2e
```

**Checklist Lulus:**
- [ ] `tsc --noEmit` keluar dengan kode `0`.
- [ ] `npm run build` selesai tanpa error.
- [ ] `npm run lint` dan `npm run format:check` bersih.
- [ ] Semua unit test (`src/**/*.spec.ts`) lulus.
- [ ] Semua e2e test (`test/**/*.e2e-spec.ts`) lulus (termasuk `test/app.e2e-spec.ts` dan `test/recipes.e2e-spec.ts`).
- [ ] Data terverifikasi tersimpan di MongoDB Atlas (`recipes_db.recipes`) dan server background sudah dihentikan.
- [ ] `docs/QUIZ_ANALYSIS.md` selesai ditulis.
