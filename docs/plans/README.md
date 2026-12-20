# Implementation Plan — Recipe Management API (Kuis Sesi 11)

Dokumen ini adalah index utama rencana implementasi **Recipe Management API** berdasarkan seluruh ketentuan pada [`docs/SPEC.md`](../SPEC.md), aturan pada [`AGENTS.md`](../../AGENTS.md), serta konvensi pada `.agents/skills/` (`nestjs`, `nestjs-feature`, `nestjs-data`, `nestjs-testing`).

---

## Ringkasan Ruang Lingkup

- **In-Scope:**
  - Koneksi persisten MongoDB ke database **`recipes_db`**, collection **`recipes`** via `@nestjs/mongoose`.
  - Modul `Recipes` dengan arsitektur berlapis: `Controller → Service → Repository → Mongoose Model → MongoDB`.
  - Endpoint `POST /recipes` (`201 Created`) dan `GET /recipes` (`200 OK`).
  - Validasi payload masuk secara global menggunakan `ValidationPipe` + `class-validator` / `class-transformer`.
  - Penanganan error duplikat `code` (MongoDB error `11000` → `409 Conflict`).
  - Pengujian terfokus (unit test Vitest, e2e test Supertest, verifikasi live HTTP & MongoDB Atlas) + jawaban tertulis Soal 7.
- **Out-of-Scope (Dilarang Dibuat):**
  - Frontend / UI.
  - Penyimpanan data in-memory / array lokal.
  - Endpoint selain `POST /recipes` dan `GET /recipes` (`GET /recipes/:id`, `PATCH`, `PUT`, `DELETE`), autentikasi, atau pagination.

---

## Arsitektur Target

```mermaid
flowchart LR
    Client["Client / Postman / Supertest"] --> Pipe["Global ValidationPipe"]
    Pipe --> Controller["RecipesController\n(@Controller('recipes'))"]
    Controller --> Service["RecipesService\n(Business Rules & 11000 -> 409)"]
    Service --> Repo["RecipesRepository\n(@InjectModel(Recipe.name))"]
    Repo --> Model["Mongoose Model<RecipeDocument>"]
    Model --> DB[("MongoDB Atlas\nrecipes_db.recipes")]
```

---

## Temuan Audit Awal & Keputusan Desain

Sebelum implementasi dimulai, audit terhadap codebase eksisting menemukan beberapa hal penting yang harus diselesaikan dalam plan ini:

1. **Database target pada `.env` saat ini mengarah ke `test`, bukan `recipes_db`:**
   - `MONGODB_URI` di `.env` menggunakan `mongodb+srv://.../` (pathname `/`), sementara `src/app.module.ts` hanya meneruskan `{ uri: dbConfig.uri }` tanpa `dbName`.
   - **Keputusan:** Tambahkan properti `dbName` pada `databaseConfig` (`src/config/database.config.ts`) dengan default `'recipes_db'` (bisa di-override lewat `MONGODB_DB_NAME`), lalu teruskan `{ uri: dbConfig.uri, dbName: dbConfig.dbName }` di `MongooseModule.forRootAsync`. Ini memastikan aplikasi selalu menulis ke `recipes_db` sekaligus memudahkan isolasi database saat e2e test.
2. **Dependency validasi belum terpasang:**
   - `class-validator` dan `class-transformer` belum ada di `package.json`. Akan dipasang pada Fase 1.
3. **SWC Builder vs TypeScript Typecheck:**
   - `nest-cli.json` menggunakan `"builder": "swc"`, yang mempercepat `npm run build` tetapi tidak melakukan full typecheck secara default.
   - **Keputusan:** Setiap langkah verifikasi menjalankan `npx tsc --noEmit`, `npm run build`, dan `npm run lint` (`oxlint --type-aware`).
4. **Konvensi ESM & Dependency Injection (`AGENTS.md` & `nestjs` skill):**
   - Project memakai `"type": "module"`: seluruh import relatif wajib berakhiran `.js`.
   - **Dilarang** memakai `import type` untuk class yang di-inject lewat constructor atau digunakan sebagai tipe parameter DTO pada controller (`RecipesService`, `RecipesRepository`, `CreateRecipeDto`, `Recipe`) karena `emitDecoratorMetadata` membutuhkan referensi runtime.
   - Semua mock test menggunakan Vitest (`vi.fn()`), bukan Jest (`jest.fn()`).
5. **Catatan Validasi Field Opsional (`instructions` & `isPublished`):**
   - `SPEC.md` mencantumkan `@IsOptional()` untuk `instructions` dan `isPublished`. Sesuai catatan `.agents/skills/nestjs`, `@IsOptional()` meloloskan nilai `null`. Pada implementasi kita bisa memilih memakai `@IsOptional()` sesuai teks spesifikasi atau `@ValidateIf((_, value) => value !== undefined)` agar `null` ditolak dengan `400 Bad Request` (perlu konfirmasi user sebelum eksekusi jika ingin lebih ketat).

---

## Urutan Pengerjaan Bertahap

| Fase | Fokus | File Rencana | File Utama yang Dibuat / Diubah |
| :--- | :--- | :--- | :--- |
| **Fase 1** | Setup Dependency, Konfigurasi Database `recipes_db`, & Global `ValidationPipe` | [`phase-1-setup-and-config.md`](./phase-1-setup-and-config.md) | `package.json`, `.env.example`, `src/config/database.config.ts`, `src/app.module.ts`, `src/main.ts` |
| **Fase 2** | Implementasi Modul `Recipes` (Schema, DTO, Repository, Service, Controller, Module) | [`phase-2-recipes-module.md`](./phase-2-recipes-module.md) | `src/recipes/schemas/recipe.schema.ts`, `src/recipes/dto/create-recipe.dto.ts`, `src/recipes/recipes.repository.ts`, `src/recipes/recipes.service.ts`, `src/recipes/recipes.controller.ts`, `src/recipes/recipes.module.ts`, `src/app.module.ts` |
| **Fase 3** | Pengujian (Unit, E2E, Live HTTP + Atlas DB) & Deliverable Analisis Soal 7 | [`phase-3-testing-and-verification.md`](./phase-3-testing-and-verification.md) | `src/recipes/recipes.repository.spec.ts`, `src/recipes/recipes.service.spec.ts`, `src/recipes/recipes.controller.spec.ts`, `test/recipes.e2e-spec.ts`, `docs/QUIZ_ANALYSIS.md` |
| **Fase 4** | Melengkapi Endpoint CRUD (`GET /:id`, `PUT`, `PATCH`, `DELETE`) & Update `SPEC.md` | [`phase-4-crud-endpoints.md`](./phase-4-crud-endpoints.md) | `docs/SPEC.md`, `src/recipes/pipes/parse-object-id.pipe.ts`, `src/recipes/dto/update-recipe.dto.ts`, `src/recipes/recipes.{repository,service,controller}.ts`, unit & e2e tests |

---

## Kriteria Penerimaan Akhir (Selaras `SPEC.md` Bagian 7 & Bagian 8)

- [ ] `npx tsc --noEmit`, `npm run build`, `npm run lint`, dan `npm run format:check` lulus tanpa error.
- [ ] Seluruh unit test (`npm test`) dan e2e test (`npm run test:e2e`) lulus.
- [ ] **Skenario 1 (Create Valid):** `POST /recipes` dengan payload `Nasi Goreng` (`RCP-001`, `duration: 20`, `servings: 2`, `category: "Masakan"`) mengembalikan `201 Created` dengan `_id`, `isPublished: true`, `createdAt`, dan `updatedAt`.
- [ ] **Skenario 2 (Find All):** `GET /recipes` mengembalikan `200 OK` berupa array JSON berisi resep tersimpan.
- [ ] **Skenario 3 (Validasi Gagal):** `POST /recipes` dengan `servings: -5`, tanpa field wajib (`name`/`category`), format `code` salah, atau field tak dikenal mengembalikan `400 Bad Request`.
- [ ] **Skenario Duplikat:** `POST /recipes` dengan `code` yang sudah ada mengembalikan `409 Conflict`.
- [ ] **Skenario 4 (Verifikasi DB):** Dokumen tersimpan di MongoDB Atlas pada database `recipes_db`, collection `recipes`.
- [ ] **Deliverable Non-Kode (Soal 7):** Jawaban tertulis 3 pertanyaan analisis tersedia di `docs/QUIZ_ANALYSIS.md`.
