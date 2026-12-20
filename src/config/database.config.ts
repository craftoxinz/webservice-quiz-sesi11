import { registerAs } from '@nestjs/config';
import { z } from 'zod';

const mongoUriSchema = z
  .string({ message: 'MONGODB_URI environment variable is required' })
  .trim()
  .min(1, 'MONGODB_URI environment variable is required');

export const databaseConfig = registerAs('database', () => ({
  uri: mongoUriSchema.parse(process.env.MONGODB_URI),
}));
