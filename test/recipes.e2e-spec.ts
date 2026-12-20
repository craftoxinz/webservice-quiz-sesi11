import { type INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test, type TestingModule } from '@nestjs/testing';
import { type Connection } from 'mongoose';
import request from 'supertest';
import { type App } from 'supertest/types.js';
import { configureApp } from '../src/app.setup.js';

describe('Recipes (e2e)', () => {
  let app: INestApplication<App>;
  let connection: Connection;

  beforeAll(async () => {
    process.env.MONGODB_DB_NAME = 'recipes_db_e2e_test';
    const { AppModule } = await import('../src/app.module.js');

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    connection = app.get<Connection>(getConnectionToken());
    await connection.dropDatabase();
    await connection.model('Recipe').syncIndexes();
  }, 20_000);

  afterAll(async () => {
    if (connection) {
      await connection.dropDatabase();
    }
    if (app) {
      await app.close();
    }
  });

  it('GET /recipes returns empty array initially', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/recipes')
      .expect(200);
    expect(res.body).toEqual([]);
  });

  it('POST /recipes creates a valid recipe (201) with defaults and timestamps', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/recipes')
      .send({
        name: 'Nasi Goreng',
        code: 'RCP-001',
        duration: 20,
        servings: 2,
        category: 'Masakan',
      })
      .expect(201);

    expect(res.body).toMatchObject({
      name: 'Nasi Goreng',
      code: 'RCP-001',
      duration: 20,
      servings: 2,
      category: 'Masakan',
      isPublished: true,
    });
    expect(res.body._id).toBeDefined();
    expect(res.body.createdAt).toBeDefined();
    expect(res.body.updatedAt).toBeDefined();
  });

  it('GET /recipes returns stored recipes (200)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/recipes')
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].code).toBe('RCP-001');
  });

  it('POST /recipes rejects duplicate code with 409 Conflict', async () => {
    await request(app.getHttpServer())
      .post('/api/recipes')
      .send({
        name: 'Nasi Goreng Spesial',
        code: 'RCP-001',
        duration: 25,
        servings: 3,
        category: 'Masakan',
      })
      .expect(409);
  });

  it('POST /recipes rejects servings: -5 with 400 Bad Request', async () => {
    await request(app.getHttpServer())
      .post('/api/recipes')
      .send({
        name: 'Soto Ayam',
        code: 'RCP-002',
        duration: 30,
        servings: -5,
        category: 'Masakan',
      })
      .expect(400);
  });

  it('POST /recipes rejects missing required fields with 400 Bad Request', async () => {
    await request(app.getHttpServer())
      .post('/api/recipes')
      .send({
        code: 'RCP-003',
        duration: 15,
        servings: 1,
      })
      .expect(400);
  });

  it('POST /recipes rejects invalid code format with 400 Bad Request', async () => {
    await request(app.getHttpServer())
      .post('/api/recipes')
      .send({
        name: 'Rendang',
        code: 'RCP-1',
        duration: 60,
        servings: 4,
        category: 'Masakan',
      })
      .expect(400);
  });

  it('POST /recipes rejects null for optional fields with 400 Bad Request', async () => {
    await request(app.getHttpServer())
      .post('/api/recipes')
      .send({
        name: 'Sate Ayam',
        code: 'RCP-004',
        duration: 25,
        servings: 2,
        category: 'Masakan',
        instructions: null,
      })
      .expect(400);
  });

  it('POST /recipes rejects unknown fields with 400 Bad Request', async () => {
    await request(app.getHttpServer())
      .post('/api/recipes')
      .send({
        name: 'Gado-Gado',
        code: 'RCP-005',
        duration: 15,
        servings: 2,
        category: 'Masakan',
        extraField: 'not allowed',
      })
      .expect(400);
  });

  it('POST /recipes accepts valid optional instructions and isPublished', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/recipes')
      .send({
        name: 'Bakso Sapi',
        code: 'RCP-006',
        duration: 45,
        servings: 4,
        category: 'Masakan',
        instructions: 'Rebus kaldu hingga harum.',
        isPublished: false,
      })
      .expect(201);

    expect(res.body).toMatchObject({
      code: 'RCP-006',
      instructions: 'Rebus kaldu hingga harum.',
      isPublished: false,
    });
  });

  describe('Single-recipe CRUD (/recipes/:id)', () => {
    const missingId = '507f1f77bcf86cd799439011';
    let rcp1Id: string;

    beforeAll(async () => {
      const res = await request(app.getHttpServer())
        .get('/api/recipes')
        .expect(200);
      const rcp1 = (res.body as Array<{ _id: string; code: string }>).find(
        (r) => r.code === 'RCP-001',
      );
      if (!rcp1) {
        throw new Error('Expected RCP-001 to exist');
      }
      rcp1Id = rcp1._id;
    });

    it('GET /recipes/:id returns the recipe (200)', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/recipes/${rcp1Id}`)
        .expect(200);
      expect(res.body._id).toBe(rcp1Id);
      expect(res.body.code).toBe('RCP-001');
    });

    it('GET /recipes/:id rejects invalid ObjectId with 400', async () => {
      await request(app.getHttpServer())
        .get('/api/recipes/invalid-id')
        .expect(400);
    });

    it('GET /recipes/:id returns 404 for a non-existent id', async () => {
      await request(app.getHttpServer())
        .get(`/api/recipes/${missingId}`)
        .expect(404);
    });

    it('PUT /recipes/:id replaces the recipe fully (200)', async () => {
      const res = await request(app.getHttpServer())
        .put(`/api/recipes/${rcp1Id}`)
        .send({
          name: 'Nasi Goreng Kampung',
          code: 'RCP-001',
          duration: 30,
          servings: 4,
          category: 'Masakan Nusantara',
        })
        .expect(200);

      expect(res.body).toMatchObject({
        _id: rcp1Id,
        name: 'Nasi Goreng Kampung',
        code: 'RCP-001',
        duration: 30,
        servings: 4,
        category: 'Masakan Nusantara',
        isPublished: true,
      });
    });

    it('PUT /recipes/:id rejects incomplete payload with 400', async () => {
      await request(app.getHttpServer())
        .put(`/api/recipes/${rcp1Id}`)
        .send({ name: 'Incomplete' })
        .expect(400);
    });

    it('PUT /recipes/:id rejects invalid id with 400', async () => {
      await request(app.getHttpServer())
        .put('/api/recipes/invalid-id')
        .send({
          name: 'Nasi Goreng',
          code: 'RCP-001',
          duration: 20,
          servings: 2,
          category: 'Masakan',
        })
        .expect(400);
    });

    it('PUT /recipes/:id returns 404 for a non-existent id', async () => {
      await request(app.getHttpServer())
        .put(`/api/recipes/${missingId}`)
        .send({
          name: 'Nasi Goreng',
          code: 'RCP-099',
          duration: 20,
          servings: 2,
          category: 'Masakan',
        })
        .expect(404);
    });

    it('PUT /recipes/:id rejects duplicate code with 409', async () => {
      await request(app.getHttpServer())
        .put(`/api/recipes/${rcp1Id}`)
        .send({
          name: 'Nasi Goreng Duplicate',
          code: 'RCP-006',
          duration: 20,
          servings: 2,
          category: 'Masakan',
        })
        .expect(409);
    });

    it('PATCH /recipes/:id updates partial fields (200)', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/recipes/${rcp1Id}`)
        .send({ duration: 15, instructions: 'Tumis cepat dengan api besar.' })
        .expect(200);

      expect(res.body).toMatchObject({
        _id: rcp1Id,
        name: 'Nasi Goreng Kampung',
        duration: 15,
        instructions: 'Tumis cepat dengan api besar.',
      });
    });

    it('PATCH /recipes/:id rejects null field value with 400', async () => {
      await request(app.getHttpServer())
        .patch(`/api/recipes/${rcp1Id}`)
        .send({ instructions: null })
        .expect(400);
    });

    it('PATCH /recipes/:id rejects unknown field with 400', async () => {
      await request(app.getHttpServer())
        .patch(`/api/recipes/${rcp1Id}`)
        .send({ foo: 'bar' })
        .expect(400);
    });

    it('PATCH /recipes/:id rejects invalid id with 400', async () => {
      await request(app.getHttpServer())
        .patch('/api/recipes/invalid-id')
        .send({ duration: 15 })
        .expect(400);
    });

    it('PATCH /recipes/:id returns 404 for a non-existent id', async () => {
      await request(app.getHttpServer())
        .patch(`/api/recipes/${missingId}`)
        .send({ duration: 15 })
        .expect(404);
    });

    it('PATCH /recipes/:id rejects duplicate code with 409', async () => {
      await request(app.getHttpServer())
        .patch(`/api/recipes/${rcp1Id}`)
        .send({ code: 'RCP-006' })
        .expect(409);
    });

    it('DELETE /recipes/:id removes the recipe (204) and subsequent GET returns 404', async () => {
      await request(app.getHttpServer())
        .delete(`/api/recipes/${rcp1Id}`)
        .expect(204);

      await request(app.getHttpServer())
        .get(`/api/recipes/${rcp1Id}`)
        .expect(404);
    });

    it('DELETE /recipes/:id rejects invalid id with 400', async () => {
      await request(app.getHttpServer())
        .delete('/api/recipes/invalid-id')
        .expect(400);
    });

    it('DELETE /recipes/:id returns 404 for a non-existent id', async () => {
      await request(app.getHttpServer())
        .delete(`/api/recipes/${missingId}`)
        .expect(404);
    });
  });
});
