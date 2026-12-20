# Recipe Management API (Kuis Sesi 11)

Backend REST API untuk pengelolaan katalog resep masakan menggunakan **NestJS 12**, **TypeScript**, dan **MongoDB (Mongoose)**. Seluruh endpoint berada di bawah global prefix **`/api`** (`src/app.setup.ts`) dengan validasi request otomatis menggunakan `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`) serta validasi parameter `:id` berbasis MongoDB ObjectId.

---

## Tech Stack & Arsitektur

- **Framework:** NestJS 12 (`@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`), ESM (`"type": "module"`)
- **Bahasa:** TypeScript 6 (build dengan SWC + `typeCheck: true`)
- **Database & ODM:** MongoDB + `@nestjs/mongoose` & Mongoose 9
- **Validasi Payload:** `class-validator` & `class-transformer`
- **Konfigurasi:** `@nestjs/config` (`registerAs` + `ConfigType`) dengan validasi env menggunakan Zod 4
- **Testing & Quality:** Vitest 4, Supertest, Oxlint (`--type-aware`), Prettier

### Alur Layer

```text
Client / Postman → Global ValidationPipe → RecipesController → RecipesService → RecipesRepository → Mongoose Model → MongoDB (recipes_db.recipes)
```

### Struktur Folder `src/`

```text
src/
├── config/
│   ├── app.config.ts
│   ├── database.config.ts
│   └── index.ts
├── recipes/
│   ├── dto/
│   │   ├── create-recipe.dto.ts
│   │   └── update-recipe.dto.ts
│   ├── pipes/
│   │   ├── parse-object-id.pipe.ts
│   │   └── parse-object-id.pipe.spec.ts
│   ├── schemas/
│   │   └── recipe.schema.ts
│   ├── recipes.controller.ts
│   ├── recipes.controller.spec.ts
│   ├── recipes.service.ts
│   ├── recipes.service.spec.ts
│   ├── recipes.repository.ts
│   ├── recipes.repository.spec.ts
│   └── recipes.module.ts
├── app.controller.ts
├── app.controller.spec.ts
├── app.module.ts
├── app.service.ts
├── app.setup.ts
└── main.ts
```

---

## Prasyarat & Instalasi

- **Node.js:** v20+ (lingkungan proyek ini menggunakan **Node.js v24**)
- **Package Manager:** `npm` (`package-lock.json`)
- **Database:** MongoDB lokal atau MongoDB Atlas

### 1. Install Dependensi

```bash
npm install
```

### 2. Konfigurasi Environment (`.env`)

Salin `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Isi variabel sesuai `.env.example`:

```env
# Server Configuration
PORT=3000

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/recipes_db
MONGODB_DB_NAME=recipes_db
```

- `PORT` bersifat opsional (default `3000`).
- `MONGODB_URI` wajib diisi (aplikasi gagal start jika kosong).
- `MONGODB_DB_NAME` opsional (default `recipes_db`).

---

## Menjalankan Aplikasi

Seluruh perintah sesuai script pada `package.json`:

| Kebutuhan | Perintah | Keterangan |
| :--- | :--- | :--- |
| Development | `npm run start` | Menjalankan aplikasi NestJS |
| Development (Watch) | `npm run start:dev` | Restart otomatis saat file berubah |
| Debug (Watch) | `npm run start:debug` | Mode debug dengan hot reload |
| Build & Typecheck | `npm run build` | Kompilasi SWC sekaligus typecheck (`nest-cli.json`) |
| Typecheck mandiri | `npx tsc --noEmit` | Pengecekan tipe TypeScript tanpa emit file |
| Production | `npm run start:prod` | Menjalankan hasil build (`node dist/main`) |
| Lint | `npm run lint` | `oxlint --type-aware src/ test/` |
| Format Check | `npm run format:check` | Mengecek kerapian format Prettier |
| Format Write | `npm run format` | Merapikan format kode dengan Prettier |
| Unit Test | `npm test` | Menjalankan unit test dengan Vitest |
| E2E Test | `npm run test:e2e` | Menjalankan e2e test (`recipes_db_e2e_test`) |
| Coverage | `npm run test:cov` | Laporan coverage unit test |

---

## Dokumentasi API

Semua endpoint berada di bawah prefix **`/api`** (`http://localhost:3000/api`).

| Method | Endpoint | Status Sukses | Error Umum | Deskripsi |
| :--- | :--- | :---: | :---: | :--- |
| `GET` | `/api` | `200 OK` | — | Health/root check (`Hello World!`) |
| `POST` | `/api/recipes` | `201 Created` | `400`, `409` | Membuat resep baru |
| `GET` | `/api/recipes` | `200 OK` | — | Mengambil seluruh daftar resep |
| `GET` | `/api/recipes/:id` | `200 OK` | `400`, `404` | Mengambil detail 1 resep berdasarkan ObjectId |
| `PUT` | `/api/recipes/:id` | `200 OK` | `400`, `404`, `409` | Mengganti penuh data resep (`CreateRecipeDto`) |
| `PATCH` | `/api/recipes/:id` | `200 OK` | `400`, `404`, `409` | Memperbarui sebagian field resep (`UpdateRecipeDto`) |
| `DELETE` | `/api/recipes/:id` | `204 No Content` | `400`, `404` | Menghapus resep (tanpa response body) |

### Aturan Validasi Utama

Global `ValidationPipe` aktif dengan `whitelist: true`, `forbidNonWhitelisted: true`, dan `transform: true`:

| Field | Wajib (`POST` / `PUT`) | Aturan Validasi | Default / Catatan |
| :--- | :---: | :--- | :--- |
| `name` | Ya | String, tidak kosong, minimal 3 karakter | Di-`trim` di schema |
| `code` | Ya | String, tidak kosong, pola `/^RCP-\d{3}$/` (contoh: `RCP-001`) | Unik (`409` jika duplikat) |
| `duration` | Ya | Bilangan bulat (`@IsInt()`), minimal `1` | Satuan menit |
| `servings` | Ya | Bilangan bulat (`@IsInt()`), minimal `1` | — |
| `category` | Ya | String, tidak kosong | Di-`trim` di schema |
| `instructions` | Tidak | String; boleh tidak dikirim, namun `null` ditolak `400` | `@ValidateIf((_, v) => v !== undefined)` |
| `isPublished` | Tidak | Boolean; boleh tidak dikirim, namun `null` ditolak `400` | Default `true` |

Pada `PATCH /api/recipes/:id` (`UpdateRecipeDto`), seluruh field di atas bersifat opsional namun tetap menolak nilai `null` maupun field tak dikenal dengan `400 Bad Request`. Parameter `:id` divalidasi oleh `ParseObjectIdPipe` (`400 Bad Request` jika bukan ObjectId yang valid).

### Contoh Request & Respons

#### `POST /api/recipes` — Request Valid

```json
{
  "name": "Nasi Goreng",
  "code": "RCP-001",
  "duration": 20,
  "servings": 2,
  "category": "Masakan"
}
```

#### `201 Created`

```json
{
  "_id": "6b278a8af473207aa1029420",
  "name": "Nasi Goreng",
  "code": "RCP-001",
  "duration": 20,
  "servings": 2,
  "category": "Masakan",
  "isPublished": true,
  "createdAt": "2026-12-20T07:58:02.442Z",
  "updatedAt": "2026-12-20T07:58:02.442Z",
  "__v": 0
}
```

#### `GET /api/recipes` — `200 OK`

```json
[
  {
    "_id": "6b278a8af473207aa1029420",
    "name": "Nasi Goreng",
    "code": "RCP-001",
    "duration": 20,
    "servings": 2,
    "category": "Masakan",
    "isPublished": true,
    "createdAt": "2026-12-20T07:58:02.442Z",
    "updatedAt": "2026-12-20T07:58:02.442Z",
    "__v": 0
  }
]
```

#### `400 Bad Request` (contoh payload `servings: -5`)

```json
{
  "message": ["servings must not be less than 1"],
  "error": "Bad Request",
  "statusCode": 400
}
```

#### `409 Conflict` (contoh duplikat `code`)

```json
{
  "message": "Recipe with code \"RCP-001\" already exists",
  "error": "Conflict",
  "statusCode": 409
}
```

---

## Pengujian

### 1. Automated Tests (Vitest)

```bash
npm test
npm run test:e2e
```

> E2E test (`test/recipes.e2e-spec.ts`) menggunakan database terisolasi `recipes_db_e2e_test` yang dibersihkan otomatis saat `beforeAll` dan `afterAll`.

### 2. Import & Jalankan `postman_collection.json` di Postman

1. Pastikan server berjalan (`npm run start:dev` atau `npm run start:prod`).
2. Buka **Postman** → klik **Import** → pilih file [`postman_collection.json`](./postman_collection.json) di root proyek.
3. Collection **Recipe Management API (Kuis Sesi 11)** memiliki 3 folder (`App`, `Recipes — CRUD (Happy Path)`, dan `Recipes — Validation & Error Scenarios`) dengan total 21 request dan 3 collection variables:
   - `baseUrl`: `http://localhost:3000`
   - `recipeId`: terisi otomatis dari respons `POST /api/recipes` (atau item pertama `GET /api/recipes`)
   - `notFoundId`: `507f1f77bcf86cd799439011`
4. Klik kanan nama collection → **Run collection** untuk menjalankan seluruh skenario beserta test script otomatis (`200`, `201`, `204`, `400`, `404`, `409`).
   - *Catatan:* Jika kode `RCP-001` sudah ada di database, request Create Valid akan mengembalikan `409 Conflict`. Hapus dokumen `RCP-001` terlebih dahulu atau ubah nilai `code` sebelum menjalankannya.

### 3. Verifikasi Data di MongoDB Compass

1. Buka **MongoDB Compass** dan hubungkan menggunakan URI MongoDB yang sama dengan `.env` (tanpa membagikan kredensial).
2. Pilih database **`recipes_db`**.
3. Buka collection **`recipes`**.
4. Pastikan dokumen resep tampil beserta field otomatis `isPublished`, `createdAt`, dan `updatedAt`.

---

## Dokumentasi Terkait

- Spesifikasi API & skenario pengujian: [`docs/SPEC.md`](./docs/SPEC.md)
- Rencana implementasi bertahap: [`docs/plans/README.md`](./docs/plans/README.md)
- Jawaban analisis arsitektur (Soal 7): [`docs/QUIZ_ANALYSIS.md`](./docs/QUIZ_ANALYSIS.md)
