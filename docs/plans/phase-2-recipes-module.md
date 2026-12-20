# Fase 2 — Implementasi Modul `Recipes`

[← Fase 1](./phase-1-setup-and-config.md) | [Index](./README.md) | [Lanjut ke Fase 3 →](./phase-3-testing-and-verification.md)

## Tujuan Fase

Membangun seluruh fitur pengelolaan resep di bawah `src/recipes/` dengan pemisahan layer yang ketat:

`RecipesController → RecipesService → RecipesRepository → Mongoose Model → MongoDB (recipes_db.recipes)`

---

## Daftar File yang Dibuat & Diubah

| Aksi | File | Tanggung Jawab |
| :--- | :--- | :--- |
| **NEW** | `src/recipes/schemas/recipe.schema.ts` | Mongoose `@Schema`, `@Prop`, tipe `RecipeDocument`, dan `RecipeSchema`. |
| **NEW** | `src/recipes/dto/create-recipe.dto.ts` | Validasi payload `POST /recipes` menggunakan `class-validator`. |
| **NEW** | `src/recipes/recipes.repository.ts` | Layer akses data Mongoose (`create`, `findAll`) via `@InjectModel(Recipe.name)`. |
| **NEW** | `src/recipes/recipes.service.ts` | Layer logika bisnis; delegasi ke `RecipesRepository` & pemetaan duplicate key `11000` → `409 Conflict`. |
| **NEW** | `src/recipes/recipes.controller.ts` | Layer HTTP (`POST /recipes`, `GET /recipes`); hanya menerima request dan memanggil service. |
| **NEW** | `src/recipes/recipes.module.ts` | Registrasi `MongooseModule.forFeature`, controller, dan providers (`RecipesService`, `RecipesRepository`). |
| **MODIFY** | `src/app.module.ts` | Daftarkan `RecipesModule` ke array `imports`. |

> **Aturan Wajib (`SPEC.md` Bagian 3 & `AGENTS.md`):**
> - Dilarang instansiasi dependency manual dengan `new` (seperti `new RecipesRepository()`).
> - Dilarang menulis query Mongoose di `RecipesController` atau `RecipesService`.
> - Semua import relatif diakhiri `.js`.
> - Jangan gunakan `import type` untuk class yang di-inject atau digunakan sebagai tipe parameter DTO (`CreateRecipeDto`, `RecipesService`, `RecipesRepository`, `Recipe`).

---

## Urutan Pengerjaan & Checklist Tugas

### 2.1 Mongoose Schema (`src/recipes/schemas/recipe.schema.ts`)
- [ ] Buat folder `src/recipes/schemas/` dan file `recipe.schema.ts`.
- [ ] Definisikan `@Schema({ timestamps: true, collection: 'recipes' })` pada class `Recipe`:
  - `name`: `@Prop({ required: true, minlength: 3, trim: true })` (`string`)
  - `code`: `@Prop({ required: true, unique: true, trim: true, match: /^RCP-\d{3}$/ })` (`string`)
  - `duration`: `@Prop({ required: true, min: 1 })` (`number`)
  - `servings`: `@Prop({ required: true, min: 1 })` (`number`)
  - `category`: `@Prop({ required: true, trim: true })` (`string`)
  - `instructions`: `@Prop({ required: false })` (`string | undefined`, properti `instructions?: string`)
  - `isPublished`: `@Prop({ default: true })` (`boolean`)
- [ ] Export:
  - `export type RecipeDocument = HydratedDocument<Recipe>;`
  - `export const RecipeSchema = SchemaFactory.createForClass(Recipe);`

### 2.2 Create DTO (`src/recipes/dto/create-recipe.dto.ts`)
- [ ] Buat folder `src/recipes/dto/` dan file `create-recipe.dto.ts`.
- [ ] Definisikan class `CreateRecipeDto` dengan decorator validasi:
  - `name`: `@IsString()`, `@IsNotEmpty()`, `@MinLength(3)`
  - `code`: `@IsString()`, `@IsNotEmpty()`, `@Matches(/^RCP-\d{3}$/)`
  - `duration`: `@IsInt()`, `@Min(1)`
  - `servings`: `@IsInt()`, `@Min(1)`
  - `category`: `@IsString()`, `@IsNotEmpty()`
  - `instructions?`: `@IsOptional()`, `@IsString()` *(atau `@ValidateIf((_, value) => value !== undefined)` jika ingin menolak `null` secara eksplisit sesuai catatan `.agents/skills/nestjs`)*
  - `isPublished?`: `@IsOptional()`, `@IsBoolean()` *(catatan sama seperti `instructions`)*
- [ ] Pastikan tidak ada decorator `class-transformer` yang memaksa koersi string tidak valid menjadi integer secara diam-diam (mis. biarkan `"abc"` tetap ditolak `400 Bad Request`).

### 2.3 Repository Layer (`src/recipes/recipes.repository.ts`)
- [ ] Buat `RecipesRepository` dengan decorator `@Injectable()`.
- [ ] Inject Mongoose Model lewat constructor:
  ```ts
  constructor(
    @InjectModel(Recipe.name)
    private readonly recipeModel: Model<RecipeDocument>,
  ) {}
  ```
- [ ] Implementasikan 2 method sesuai `SPEC.md` Bagian 6:
  - `create(data: CreateRecipeDto): Promise<RecipeDocument>` → `return this.recipeModel.create(data);`
  - `findAll(): Promise<RecipeDocument[]>` → `return this.recipeModel.find().exec();`

### 2.4 Service Layer (`src/recipes/recipes.service.ts`)
- [ ] Buat `RecipesService` dengan decorator `@Injectable()`.
- [ ] Inject `RecipesRepository` lewat constructor (value import `./recipes.repository.js`, bukan `import type`).
- [ ] Implementasikan:
  - `async create(createRecipeDto: CreateRecipeDto): Promise<RecipeDocument>`:
    - Panggil `await this.recipesRepository.create(createRecipeDto)` dalam blok `try/catch`.
    - Ikuti aturan `.agents/skills/nestjs-data` (*map constraint violations, don't pre-check*): jika error memiliki `code === 11000` (MongoDB duplicate key error), lempar `new ConflictException(\`Recipe with code "${createRecipeDto.code}" already exists\`)`.
    - Error lainnya langsung di-rethrow.
  - `findAll(): Promise<RecipeDocument[]>`:
    - Delegasikan langsung ke `this.recipesRepository.findAll()`.

### 2.5 Controller Layer (`src/recipes/recipes.controller.ts`)
- [ ] Buat `RecipesController` dengan `@Controller('recipes')`.
- [ ] Inject `RecipesService` lewat constructor (value import `./recipes.service.js`).
- [ ] Implementasikan tepat 2 handler (jangan tambahkan endpoint out-of-scope):
  - `@Post()` (`201 Created` default NestJS):
    ```ts
    @Post()
    create(@Body() createRecipeDto: CreateRecipeDto) {
      return this.recipesService.create(createRecipeDto);
    }
    ```
  - `@Get()` (`200 OK` default NestJS):
    ```ts
    @Get()
    findAll() {
      return this.recipesService.findAll();
    }
    ```

### 2.6 Module Wiring (`src/recipes/recipes.module.ts` & `src/app.module.ts`)
- [ ] Buat `src/recipes/recipes.module.ts`:
  - `imports: [MongooseModule.forFeature([{ name: Recipe.name, schema: RecipeSchema }])]`
  - `controllers: [RecipesController]`
  - `providers: [RecipesService, RecipesRepository]`
  - Tidak perlu `@Global()` (sesuai `.agents/skills/nestjs-feature`).
- [ ] Daftarkan `RecipesModule` pada array `imports` di `src/app.module.ts`.

---

## Langkah Verifikasi Fase 2

1. **Typecheck penuh & Build:**
   ```powershell
   npx tsc --noEmit
   npm run build
   ```
   Ekspektasi: kompilasi bersih tanpa error TS1272, tanpa missing `.js` extension, dan tanpa error metadata.
2. **Lint & Format:**
   ```powershell
   npm run lint
   npm run format:check
   ```
   Ekspektasi: tidak ada pelanggaran `no-floating-promises` atau aturan oxlint lainnya.
3. **Verifikasi Audit Arsitektur:**
   - Pastikan `RecipesController` tidak mengimpor `RecipesRepository` atau `mongoose`.
   - Pastikan `RecipesService` tidak mengimpor `mongoose` atau `@InjectModel`.
   - Pastikan tidak ada keyword `new RecipesRepository` / `new RecipesService` di seluruh `src/`.
   - Pastikan hanya ada rute `POST /recipes` dan `GET /recipes` pada `RecipesController`.
