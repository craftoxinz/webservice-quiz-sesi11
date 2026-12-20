import { registerAs } from '@nestjs/config';
import { z } from 'zod';

const portSchema = z.coerce.number().int().positive().default(3000);

export const appConfig = registerAs('app', () => ({
  port: portSchema.parse(process.env.PORT),
}));
