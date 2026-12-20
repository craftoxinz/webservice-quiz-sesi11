# SPEC — Recipe Management API (Kuis Sesi 11)

## 1. Ringkasan & Ruang Lingkup

Backend REST API untuk sistem pengelolaan katalog resep masakan menggunakan **NestJS**, **TypeScript**, dan **MongoDB (Mongoose)**.

### In-Scope
- Koneksi database persisten ke MongoDB (`recipes_db`).
- Modul `Recipes` dengan arsitektur berlapis: `Controller → Service → Repository → Mongoose Model → MongoDB`.
- Endpoint CRUD lengkap: `POST /recipes` (Create), `GET /recipes` (Find All), `GET /recipes/:id` (Find One), `PUT /recipes/:id` (Replace), `PATCH /recipes/:id` (Update Partial), dan `DELETE /recipes/:id` (Delete, `204 No Content`).
- Validasi payload masuk menggunakan DTO (`class-validator` + `ValidationPipe`) dan validasi parameter `:id` menggunakan `ParseObjectIdPipe`.

### Out-of-Scope (Jangan Dibuat)
- Frontend / UI (tampilan pada materi hanya ilustrasi).
- Penyimpanan data menggunakan array lokal / in-memory.
- Autentikasi atau pagination.

---

## 2. Tech Stack & Konvensi

- **Framework:** NestJS 12 (TypeScript)
- **Database & ODM:** MongoDB + `@nestjs/mongoose` & `mongoose`
- **Validasi:** `class-validator`, `class-transformer`
- **Konfigurasi:** `@nestjs/config` menggunakan pola terpusat `registerAs` + `ConfigType` (hindari `configService.get('KEY')` berbasis string)
- **Referensi Pola:** Ikuti konvensi pada `.agents/skills/nestjs-data`

---

## 3. Arsitektur & Struktur Folder

Alur request wajib mengikuti urutan:
`Client / Postman → RecipesController → RecipesService → RecipesRepository → Mongoose Model → MongoDB`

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
│   │   └── parse-object-id.pipe.ts
│   ├── schemas/
│   │   └── recipe.schema.ts
│   ├── recipes.controller.ts
│   ├── recipes.service.ts
│   ├── recipes.repository.ts
│   └── recipes.module.ts
├── app.module.ts
└── main.ts
```

### Aturan Arsitektur Wajib
1. Pisahkan file DTO (`dto/`) dan Mongoose Schema (`schemas/`) di folder masing-masing.
2. Seluruh relasi antar-layer **wajib menggunakan constructor Dependency Injection** NestJS.
3. **Dilarang** menginstansiasi dependency secara manual dengan keyword `new` (misalnya `new RecipesRepository()`).
4. **Dilarang** menulis query Mongoose langsung di dalam `RecipesController` maupun `RecipesService`.

---

## 4. Spesifikasi Database & Mongoose Schema

- **Database:** `recipes_db`
- **Collection:** `recipes`
- **Schema Options:** `@Schema({ timestamps: true, collection: 'recipes' })`

| Field | Tipe | Wajib | Aturan Schema |
| :--- | :--- | :---: | :--- |
| `name` | `String` | Ya | `required: true`, `minlength: 3`, `trim: true` |
| `code` | `String` | Ya | `required: true`, `unique: true`, format `RCP-001` (3 digit) |
| `duration` | `Number` | Ya | `required: true`, `min: 1` (satuan menit, bilangan bulat) |
| `servings` | `Number` | Ya | `required: true`, `min: 1` (bilangan bulat) |
| `category` | `String` | Ya | `required: true`, `trim: true` |
| `instructions` | `String` | Tidak | Opsional |
| `isPublished` | `Boolean` | Tidak | `default: true` |
| `createdAt` | `Date` | Otomatis | Dihasilkan oleh `timestamps: true` |
| `updatedAt` | `Date` | Otomatis | Dihasilkan oleh `timestamps: true` |

Export tipe dokumen menggunakan `HydratedDocument<Recipe>` (contoh: `export type RecipeDocument = HydratedDocument<Recipe>`) serta `RecipeSchema = SchemaFactory.createForClass(Recipe)`.

---

## 5. Kontrak REST API & Validasi DTO

### Global Validation Pipe (`src/main.ts`)
Aktifkan `ValidationPipe` secara global agar seluruh request yang tidak valid otomatis ditolak dengan HTTP **`400 Bad Request`**:
```ts
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);
```

### Aturan `CreateRecipeDto` (`src/recipes/dto/create-recipe.dto.ts`)
- `name`: `@IsString()`, `@IsNotEmpty()`, `@MinLength(3)`
- `code`: `@IsString()`, `@IsNotEmpty()`, `@Matches(/^RCP-\d{3}$/)` (wajib 3 digit angka, contoh: `RCP-001`)
- `duration`: `@IsInt()`, `@Min(1)`
- `servings`: `@IsInt()`, `@Min(1)`
- `category`: `@IsString()`, `@IsNotEmpty()`
- `instructions`: `@ValidateIf((_, value) => value !== undefined)`, `@IsString()` (menolak `null` dengan `400 Bad Request`)
- `isPublished`: `@ValidateIf((_, value) => value !== undefined)`, `@IsBoolean()` (menolak `null` dengan `400 Bad Request`)

### Aturan `UpdateRecipeDto` (`src/recipes/dto/update-recipe.dto.ts`)
Seluruh field bersifat opsional (`?`) dengan `@ValidateIf((_, value) => value !== undefined)` agar field yang tidak dikirim dilewati, nilai `null` ditolak `400 Bad Request`, dan field yang dikirim tetap divalidasi dengan aturan yang sama seperti `CreateRecipeDto`.

### Daftar Endpoint

#### 1. `POST /recipes`
Membuat dan menyimpan resep baru ke MongoDB.
- **Request Header:** `Content-Type: application/json`
- **Contoh Request Body:**
  ```json
  {
    "name": "Nasi Goreng",
    "code": "RCP-001",
    "duration": 20,
    "servings": 2,
    "category": "Masakan"
  }
  ```
- **Respons Sukses:** `201 Created` — mengembalikan dokumen resep yang tersimpan (termasuk `_id`, `isPublished: true`, `createdAt`, `updatedAt`).
- **Respons Error:**
  - `400 Bad Request` — jika field wajib tidak ada atau melanggar aturan validasi DTO.
  - `409 Conflict` — *(opsional/praktik baik)* jika `code` sudah terdaftar (MongoDB duplicate key error `11000`).

#### 2. `GET /recipes`
Mengambil seluruh daftar resep dari collection `recipes`.
- **Respons Sukses:** `200 OK` — mengembalikan array JSON berisi dokumen resep (`[]` jika kosong).

#### 3. `GET /recipes/:id`
Mengambil detail satu resep berdasarkan MongoDB ObjectId.
- **Respons Sukses:** `200 OK` — mengembalikan dokumen resep yang sesuai.
- **Respons Error:**
  - `400 Bad Request` — jika `:id` bukan ObjectId yang valid.
  - `404 Not Found` — jika resep tidak ditemukan.

#### 4. `PUT /recipes/:id`
Mengganti seluruh data resep secara penuh menggunakan `CreateRecipeDto`.
- **Respons Sukses:** `200 OK` — mengembalikan dokumen resep yang telah diganti.
- **Respons Error:**
  - `400 Bad Request` — jika `:id` bukan ObjectId valid atau payload tidak lengkap/tidak valid.
  - `404 Not Found` — jika resep tidak ditemukan.
  - `409 Conflict` — jika `code` sudah dipakai resep lain.

#### 5. `PATCH /recipes/:id`
Memperbarui sebagian field resep menggunakan `UpdateRecipeDto`.
- **Respons Sukses:** `200 OK` — mengembalikan dokumen resep yang telah diperbarui.
- **Respons Error:**
  - `400 Bad Request` — jika `:id` bukan ObjectId valid atau payload tidak valid (termasuk `null` atau field tak dikenal).
  - `404 Not Found` — jika resep tidak ditemukan.
  - `409 Conflict` — jika `code` sudah dipakai resep lain.

#### 6. `DELETE /recipes/:id`
Menghapus satu resep berdasarkan MongoDB ObjectId.
- **Respons Sukses:** `204 No Content` — tanpa response body.
- **Respons Error:**
  - `400 Bad Request` — jika `:id` bukan ObjectId yang valid.
  - `404 Not Found` — jika resep tidak ditemukan.

---

## 6. Tanggung Jawab per Layer

- **`RecipesRepository` (`@Injectable()`)**
  - Meng-inject Mongoose Model via `@InjectModel(Recipe.name) private readonly recipeModel: Model<RecipeDocument>`.
  - Menyediakan method:
    - `create(data: CreateRecipeDto): Promise<RecipeDocument>` — menyimpan resep baru ke MongoDB.
    - `findAll(): Promise<RecipeDocument[]>` — mengambil seluruh data resep (`this.recipeModel.find().exec()`).
    - `findById(id: string): Promise<RecipeDocument | null>` — mengambil satu resep berdasarkan ID.
    - `replace(id: string, data: CreateRecipeDto): Promise<RecipeDocument | null>` — mengganti penuh satu resep secara atomik (`findOneAndReplace`).
    - `update(id: string, data: UpdateRecipeDto): Promise<RecipeDocument | null>` — memperbarui parsial satu resep secara atomik (`findByIdAndUpdate`).
    - `delete(id: string): Promise<RecipeDocument | null>` — menghapus satu resep secara atomik (`findByIdAndDelete`).
- **`RecipesService` (`@Injectable()`)**
  - Meng-inject `RecipesRepository` melalui constructor.
  - Menyediakan method `create`, `findAll`, `findOne`, `replace`, `update`, dan `remove` yang mendelegasikan akses data ke `RecipesRepository`, melempar `NotFoundException` (`404`) saat data tidak ditemukan, dan memetakan duplicate key `11000` menjadi `ConflictException` (`409`).
- **`RecipesController` (`@Controller('recipes')`)**
  - Meng-inject `RecipesService` melalui constructor.
  - Menangani `@Post()` (`201`), `@Get()` (`200`), `@Get(':id')` (`200`), `@Put(':id')` (`200`), `@Patch(':id')` (`200`), dan `@Delete(':id')` (`204 No Content`).
  - Memvalidasi parameter `:id` menggunakan `ParseObjectIdPipe`.
- **`RecipesModule`**
  - Mengimpor `MongooseModule.forFeature([{ name: Recipe.name, schema: RecipeSchema }])`.
  - Mendaftarkan `RecipesController` pada `controllers`.
  - Mendaftarkan `RecipesService` dan `RecipesRepository` pada `providers`.
  - Diimpor oleh `AppModule`.

---

## 7. Kriteria Penerimaan & Skenario Pengujian

Implementasi dinyatakan selesai jika seluruh pemeriksaan berikut lulus:

1. **Build & Typecheck:** `npm run build` / `pnpm build` selesai tanpa error TypeScript.
2. **Skenario 1 — Create Valid:** `POST /recipes` dengan payload `Nasi Goreng` (`RCP-001`, `duration: 20`, `servings: 2`, `category: "Masakan"`) mengembalikan **`201 Created`** dan field `isPublished: true`, `createdAt`, `updatedAt` terisi otomatis.
3. **Skenario 2 — Find All:** `GET /recipes` mengembalikan **`200 OK`** dengan respons berupa array JSON yang memuat data resep tersimpan.
4. **Skenario 3 — Validasi Gagal:**
   - `POST /recipes` dengan `servings: -5` mengembalikan **`400 Bad Request`**.
   - `POST /recipes` tanpa field wajib (misalnya tanpa `name` atau `category`) atau `code` tidak sesuai format `RCP-001` mengembalikan **`400 Bad Request`**.
5. **Skenario 4 — Verifikasi Database:** Data terlihat tersimpan di **MongoDB Compass** pada database `recipes_db`, collection `recipes`.

---

## 8. Catatan Deliverable Non-Kode (Soal 7)

Di luar implementasi kode, siapkan jawaban tertulis singkat untuk 3 pertanyaan analisis:
1. Bagaimana Dependency Injection bekerja dari Controller hingga Repository?
2. Apa akibat jika `RecipesRepository` tidak didaftarkan dalam `providers`?
3. Mengapa query database sebaiknya tidak berada langsung di Controller?