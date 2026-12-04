import { defineEnvVars } from '@sveltejs/kit/env';
import * as v from 'valibot';

export const variables = defineEnvVars({
  DATABASE_URL: { description: 'The database connection string.' },
  JWT_SECRET: { description: 'Secret for JsonWebToken.', schema: v.pipe(v.string(), v.minLength(16)) },
	FINNHUB_API_KEY: { description: 'Finnhub API key.', schema: v.pipe(v.string(), v.nonEmpty()) }
});
