import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
	throw new Error('DATABASE_URL is not defined');
}

const pool = new Pool({ connectionString: databaseUrl });

try {
	await migrate(drizzle(pool), { migrationsFolder: './src/db/migrations' });
	console.log('Database migrations completed');
} finally {
	await pool.end();
}
