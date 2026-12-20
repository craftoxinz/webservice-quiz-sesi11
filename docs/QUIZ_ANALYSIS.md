# Analisis Arsitektur — Deliverable Non-Kode (Soal 7)

Berikut jawaban ringkas untuk 3 pertanyaan analisis pada [`docs/SPEC.md`](./SPEC.md) Bagian 8 berdasarkan implementasi aktual di proyek ini.

---

## 1. Bagaimana Dependency Injection bekerja dari Controller hingga Repository?

NestJS menggunakan **IoC (Inversion of Control) Container** berbasis metadata TypeScript (`emitDecoratorMetadata`) untuk membuat, mengelola siklus hidup (singleton secara default), dan menyuntikkan instance antar-layer secara otomatis:

1. **Registrasi di `RecipesModule` (`src/recipes/recipes.module.ts`):**
   - `MongooseModule.forFeature([{ name: Recipe.name, schema: RecipeSchema }])` mendaftarkan Mongoose Model sebagai provider dengan token `getModelToken(Recipe.name)`.
   - `providers: [RecipesService, RecipesRepository]` mendaftarkan keduanya ke dalam container modul.
   - `controllers: [RecipesController]` mendaftarkan controller yang akan menerima request HTTP.
2. **Resolusi Berantai (Bottom-Up):**
   - Saat aplikasi bootstrap, NestJS melihat `RecipesController` membutuhkan `RecipesService` di constructor-nya.
   - Untuk membuat `RecipesService`, NestJS melihat constructor-nya membutuhkan `RecipesRepository`.
   - Untuk membuat `RecipesRepository`, NestJS membaca decorator `@InjectModel(Recipe.name)` dan menyuntikkan instance `Model<RecipeDocument>` yang disediakan oleh `MongooseModule.forFeature(...)`.
   - Instance `RecipesRepository` disuntikkan ke `RecipesService`, lalu `RecipesService` disuntikkan ke `RecipesController`—semuanya tanpa satu pun instansiasi manual (`new`).

---

## 2. Apa akibat jika `RecipesRepository` tidak didaftarkan dalam `providers`?

Aplikasi akan **gagal startup (crash saat bootstrap)** dan NestJS melempar **`UnknownDependenciesException`** dengan pesan seperti:

```text
Nest can't resolve dependencies of the RecipesService (?).
Please make sure that the argument RecipesRepository at index [0] is available in the RecipesModule context.
```

Penyebabnya adalah IoC Container mencari token `RecipesRepository` di dalam scope `RecipesModule` (serta modul yang di-import dan mengekspornya). Karena tidak ditemukan di `providers`, NestJS tidak tahu cara membuat atau menyuntikkan instance `RecipesRepository` ke constructor `RecipesService`.

---

## 3. Mengapa query database sebaiknya tidak berada langsung di Controller?

1. **Separation of Concerns (Pemisahan Tanggung Jawab):** Controller seharusnya hanya menangani lapisan HTTP (routing, parsing body/param, status code). Aturan bisnis dan pemetaan error domain (seperti mengubah duplicate key `11000` menjadi `409 Conflict`) berada di Service, sedangkan detail query ODM/database berada di Repository.
2. **Kemudahan Pengujian (Testability):** Dengan memisahkan query ke `RecipesRepository`, `RecipesService` dan `RecipesController` dapat diuji dengan unit test super cepat menggunakan mock (`vi.fn()`) tanpa perlu menyalakan koneksi MongoDB.
3. **Reusability & Maintainability:** Logika di `RecipesService` dan `RecipesRepository` dapat digunakan ulang oleh consumer non-HTTP (seperti scheduled job, queue worker, atau CLI) tanpa duplikasi query. Jika suatu saat skema query atau library database berubah, perubahan cukup dilakukan di layer Repository tanpa menyentuh Controller.
