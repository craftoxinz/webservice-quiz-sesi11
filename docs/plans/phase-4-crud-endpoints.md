# Fase 4 — Melengkapi Endpoint CRUD (`GET /:id`, `PUT`, `PATCH`, `DELETE`)

[← Fase 3](./phase-3-testing-and-verification.md) | [Index](./README.md)

## Tujuan Fase

Melengkapi operasi CRUD penuh pada modul `Recipes` dengan tetap menjaga arsitektur berlapis (`Controller → Service → Repository → Mongoose Model → MongoDB`), validasi ketat, serta operasi database atomik sesuai `.agents/skills/nestjs-data` dan `.agents/skills/nestjs-feature`:

1. Menyesuaikan ruang lingkup & kontrak API pada `docs/SPEC.md` (memindahkan `GET /recipes/:id`, `PUT`, `PATCH`, `DELETE` dari *Out-of-Scope* ke *In-Scope*).
2. Menambahkan validasi parameter `:id` agar ID yang bukan MongoDB ObjectId valid ditolak dengan `400 Bad Request`.
3. Menambahkan endpoint:
   - `GET /recipes/:id` — Ambil detail 1 resep (`200 OK` / `400` / `404`).
   - `PUT /recipes/:id` — Penggantian penuh dokumen resep (`200 OK` / `400` / `404` / `409`).
   - `PATCH /recipes/:id` — Pembaruan parsial dokumen resep (`200 OK` / `400` / `404` / `409`).
   - `DELETE /recipes/:id` — Hapus resep (`204 No Content` / `400` / `404`).
4. Melengkapi unit test, e2e test, dan verifikasi live HTTP.

---

## Daftar File yang Dibuat & Diubah

| Aksi | File | Ringkasan Perubahan |
| :--- | :--- | :--- |
| **MODIFY** | `docs/SPEC.md` | Pindahkan `GET /recipes/:id`, `PUT`, `PATCH`, `DELETE` dari *Out-of-Scope* ke *In-Scope* dan dokumentasikan kontraknya. |
| **NEW** | `src/recipes/pipes/parse-object-id.pipe.ts` | Pipe validasi MongoDB ObjectId (`isValidObjectId`); lempar `BadRequestException` (`400`) jika tidak valid. |
| **NEW** | `src/recipes/dto/update-recipe.dto.ts` | DTO untuk `PATCH /recipes/:id` dengan semua field opsional menggunakan `@ValidateIf((_, value) => value !== undefined)` agar `null` ditolak `400`. |
| **MODIFY** | `src/recipes/recipes.repository.ts` | Tambah method atomik `findById`, `replace`, `update`, dan `delete`. |
| **MODIFY** | `src/recipes/recipes.service.ts` | Tambah `findOne`, `replace`, `update`, `remove` dengan `NotFoundException` (`404`) dan mapping error `11000` → `ConflictException` (`409`). |
| **MODIFY** | `src/recipes/recipes.controller.ts` | Tambah route `@Get(':id')`, `@Put(':id')`, `@Patch(':id')`, dan `@Delete(':id')` (`@HttpCode(204)`). |
| **NEW** | `src/recipes/pipes/parse-object-id.pipe.spec.ts` | Unit test untuk `ParseObjectIdPipe`. |
| **MODIFY** | `src/recipes/recipes.repository.spec.ts` | Tambah unit test untuk `findById`, `replace`, `update`, `delete`. |
| **MODIFY** | `src/recipes/recipes.service.spec.ts` | Tambah unit test untuk `findOne`, `replace`, `update`, `remove` (termasuk `404` dan `409`). |
| **MODIFY** | `src/recipes/recipes.controller.spec.ts` | Tambah unit test delegasi 4 handler baru. |
| **MODIFY** | `test/recipes.e2e-spec.ts` | Tambah skenario e2e untuk `GET /:id`, `PUT /:id`, `PATCH /:id`, `DELETE /:id` (sukses, `400`, `404`, `409`). |

---

## Urutan Pengerjaan & Checklist Tugas

### 4.1 Pembaruan Spesifikasi (`docs/SPEC.md`)
- [ ] Perbarui **Bagian 1 (In-Scope & Out-of-Scope)**:
  - Masukkan `GET /recipes/:id`, `PUT /recipes/:id`, `PATCH /recipes/:id`, dan `DELETE /recipes/:id` ke *In-Scope*.
  - Pertahankan *Out-of-Scope* hanya untuk: Frontend/UI, penyimpanan in-memory, autentikasi, dan pagination.
- [ ] Perbarui **Bagian 3 (Struktur Folder)** dengan `pipes/parse-object-id.pipe.ts` dan `dto/update-recipe.dto.ts`.
- [ ] Perbarui **Bagian 5 (Kontrak REST API)** dan **Bagian 6 (Tanggung Jawab per Layer)** untuk mencakup 4 endpoint baru.

### 4.2 ObjectId Validation Pipe (`src/recipes/pipes/parse-object-id.pipe.ts`)
- [ ] Buat `ParseObjectIdPipe` mengimplementasikan `PipeTransform<string, string>`:
  ```ts
  import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';
  import { isValidObjectId } from 'mongoose';

  @Injectable()
  export class ParseObjectIdPipe implements PipeTransform<string, string> {
    transform(value: string): string {
      if (!isValidObjectId(value)) {
        throw new BadRequestException(`Invalid recipe id "${value}"`);
      }
      return value;
    }
  }
  ```

### 4.3 Partial Update DTO (`src/recipes/dto/update-recipe.dto.ts`)
- [ ] Buat `UpdateRecipeDto` di `src/recipes/dto/update-recipe.dto.ts` dengan seluruh field bersifat opsional (`?`) dan menggunakan `@ValidateIf((_, value) => value !== undefined)` pada setiap properti (`name`, `code`, `duration`, `servings`, `category`, `instructions`, `isPublished`) agar:
  - Field yang tidak dikirim (`undefined`) dilewati.
  - Field yang dikirim dengan nilai `null` ditolak dengan `400 Bad Request`.
  - Field yang dikirim tetap mengikuti aturan validasi yang sama dengan `CreateRecipeDto`.
- [ ] Untuk `PUT /recipes/:id` (penggantian penuh), gunakan `CreateRecipeDto` agar seluruh field wajib tetap harus dikirim.

### 4.4 Repository Layer (`src/recipes/recipes.repository.ts`)
- [ ] Tambahkan 4 method atomik (tanpa pola read-then-`save()` sesuai `.agents/skills/nestjs-data`):
  - `findById(id: string): Promise<RecipeDocument | null>` → `this.recipeModel.findById(id).exec()`
  - `replace(id: string, data: CreateRecipeDto): Promise<RecipeDocument | null>` → `this.recipeModel.findOneAndReplace({ _id: id }, { ...data, isPublished: data.isPublished ?? true }, { new: true, runValidators: true }).exec()`
  - `update(id: string, data: UpdateRecipeDto): Promise<RecipeDocument | null>` → `this.recipeModel.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true }).exec()`
  - `delete(id: string): Promise<RecipeDocument | null>` → `this.recipeModel.findByIdAndDelete(id).exec()`

### 4.5 Service Layer (`src/recipes/recipes.service.ts`)
- [ ] Tambahkan 4 method:
  - `async findOne(id: string): Promise<RecipeDocument>`: panggil `findById(id)`; jika `null`, lempar `NotFoundException`.
  - `async replace(id: string, dto: CreateRecipeDto): Promise<RecipeDocument>`: panggil `replace(id, dto)` dalam `try/catch`; tangani error `11000` → `ConflictException`; jika hasil `null`, lempar `NotFoundException`.
  - `async update(id: string, dto: UpdateRecipeDto): Promise<RecipeDocument>`: panggil `update(id, dto)` dalam `try/catch`; tangani error `11000` → `ConflictException`; jika hasil `null`, lempar `NotFoundException`.
  - `async remove(id: string): Promise<void>`: panggil `delete(id)`; jika `null`, lempar `NotFoundException`.

### 4.6 Controller Layer (`src/recipes/recipes.controller.ts`)
- [ ] Tambahkan 4 route handler dengan `@Param('id', ParseObjectIdPipe)`:
  - `@Get(':id')` → `findOne(@Param('id', ParseObjectIdPipe) id: string)` (`200 OK`)
  - `@Put(':id')` → `replace(@Param('id', ParseObjectIdPipe) id: string, @Body() createRecipeDto: CreateRecipeDto)` (`200 OK`)
  - `@Patch(':id')` → `update(@Param('id', ParseObjectIdPipe) id: string, @Body() updateRecipeDto: UpdateRecipeDto)` (`200 OK`)
  - `@Delete(':id')` + `@HttpCode(HttpStatus.NO_CONTENT)` → `remove(@Param('id', ParseObjectIdPipe) id: string)` (`204 No Content`)

### 4.7 Pengujian Unit & E2E
- [ ] Tambahkan unit test untuk `ParseObjectIdPipe`, `RecipesRepository`, `RecipesService`, dan `RecipesController`.
- [ ] Tambahkan e2e test di `test/recipes.e2e-spec.ts`:
  - `GET /recipes/:id` → `200 OK`, `400 Bad Request` (ID invalid), `404 Not Found` (ID valid tapi tidak ada).
  - `PUT /recipes/:id` → `200 OK` (replace penuh), `400` (payload tidak lengkap / ID invalid), `404` (tidak ditemukan), `409` (duplikat `code`).
  - `PATCH /recipes/:id` → `200 OK` (update parsial), `400` (nilai invalid / `null` / field asing / ID invalid), `404` (tidak ditemukan), `409` (duplikat `code`).
  - `DELETE /recipes/:id` → `204 No Content`, diikuti `GET /recipes/:id` mengembalikan `404 Not Found`; `400` untuk ID invalid; `404` untuk ID tidak ada.

---

## Langkah Verifikasi Fase 4

```powershell
npx tsc --noEmit
npm run build
npm run lint
npm run format:check
npm test
npm run test:e2e
```

**Checklist Lulus:**
- [ ] `docs/SPEC.md` sudah diperbarui sesuai ruang lingkup baru.
- [ ] Seluruh pemeriksaan typecheck, build, lint, format, unit test, dan e2e test lulus tanpa error.
- [ ] Verifikasi live HTTP untuk `GET /:id`, `PUT /:id`, `PATCH /:id`, dan `DELETE /:id` berhasil dan tidak meninggalkan server background.
