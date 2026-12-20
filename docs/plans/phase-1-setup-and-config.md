# Fase 1 — Setup Dependency, Konfigurasi Database, & Global ValidationPipe

[← Kembali ke Index](./README.md) | [Lanjut ke Fase 2 →](./phase-2-recipes-module.md)

## Tujuan Fase

Memastikan fondasi aplikasi siap sebelum modul `Recipes` dibangun:
1. Library validasi DTO (`class-validator` & `class-transformer`) terpasang.
2. Koneksi Mongoose secara eksplisit menargetkan database **`recipes_db`** melalui konfigurasi terpusat (`registerAs` + `ConfigType`).
3. `ValidationPipe` aktif secara global di `src/main.ts` sesuai kontrak `SPEC.md` Bagian 5.

---

## Daftar File yang Diubah

| Aksi | File | Ringkasan Perubahan |
| :--- | :--- | :--- |
| **MODIFY** | `package.json` & `package-lock.json` | Tambah dependency `class-validator` dan `class-transformer`. |
| **MODIFY** | `.env.example` | Dokumentasikan variabel opsional `MONGODB_DB_NAME=recipes_db`. |
| **MODIFY** | `src/config/database.config.ts` | Tambah `dbName` berbasis Zod dengan default `'recipes_db'`. |
| **MODIFY** | `src/app.module.ts` | Teruskan `dbName: dbConfig.dbName` pada `MongooseModule.forRootAsync`. |
| **MODIFY** | `src/main.ts` | Aktifkan `app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))` dan `app.enableShutdownHooks()`. |

---

## Urutan Pengerjaan & Checklist Tugas

### 1.1 Instalasi Dependency Validasi
- [ ] Jalankan `npm install class-validator class-transformer`.
- [ ] Pastikan kedua paket tercatat di `dependencies` pada `package.json` dan tidak ada warning peer dependency yang memblokir NestJS 12.

### 1.2 Konfigurasi Database `recipes_db` (`registerAs` + `ConfigType`)
- [ ] Ubah `src/config/database.config.ts`:
  - Pertahankan validasi `MONGODB_URI` dengan Zod (`mongoUriSchema`).
  - Tambahkan schema `mongoDbNameSchema = z.string().trim().min(1).default('recipes_db')`.
  - Kembalikan `{ uri: mongoUriSchema.parse(process.env.MONGODB_URI), dbName: mongoDbNameSchema.parse(process.env.MONGODB_DB_NAME) }`.
- [ ] Perbarui `.env.example` untuk menambahkan `MONGODB_DB_NAME=recipes_db`.
- [ ] Ubah `src/app.module.ts` pada `MongooseModule.forRootAsync`:
  ```ts
  MongooseModule.forRootAsync({
    inject: [databaseConfig.KEY],
    useFactory: (dbConfig: ConfigType<typeof databaseConfig>) => ({
      uri: dbConfig.uri,
      dbName: dbConfig.dbName,
    }),
  }),
  ```
  > **Catatan Konvensi:** Tetap gunakan pola `databaseConfig.KEY` + `ConfigType<typeof databaseConfig>` (tanpa `configService.get('KEY')` berbasis string) sesuai `SPEC.md` Bagian 2 dan `.agents/skills/nestjs-feature/references/structure.md`.

### 1.3 Aktivasi Global `ValidationPipe` di `src/main.ts`
- [ ] Import `ValidationPipe` dari `@nestjs/common`.
- [ ] Tambahkan konfigurasi global pipe sebelum `app.listen(port)`:
  ```ts
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.enableShutdownHooks();
  ```
- [ ] Pastikan seluruh import relatif di `src/main.ts` tetap berakhiran `.js` dan `ConfigType` memakai `import { type ConfigType }`.

---

## Langkah Verifikasi Fase 1

1. **Typecheck & Build:**
   ```powershell
   npx tsc --noEmit
   npm run build
   ```
   Ekspektasi: keluar dengan exit code `0` tanpa error TypeScript maupun SWC.
2. **Lint & Format:**
   ```powershell
   npm run lint
   npm run format:check
   ```
   Ekspektasi: tidak ada error lint (`oxlint --type-aware`) atau ketidaksesuaian format.
3. **Tes Baseline:**
   ```powershell
   npm test
   ```
   Ekspektasi: `src/app.controller.spec.ts` tetap lulus.
4. **Verifikasi Nama Database Runtime (Smoke Check):**
   - Pastikan saat aplikasi terkoneksi dengan `.env` yang ada, nama database aktif pada koneksi Mongoose adalah `recipes_db` (bukan `test`).
