import { registerAs } from '@nestjs/config';
import { z } from 'zod';

const mongoUriSchema = z
  .string({ message: 'MONGODB_URI environment variable is required' })
  .trim()
  .min(1, 'MONGODB_URI environment variable is required');

const mongoDbNameSchema = z.string().trim().min(1).default('recipes_db');

export const databaseConfig = registerAs('database', () => ({
  uri: mongoUriSchema.parse(process.env.MONGODB_URI),
  dbName: mongoDbNameSchema.parse(process.env.MONGODB_DB_NAME),
}));
