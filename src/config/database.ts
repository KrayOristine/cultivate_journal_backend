import postgres from 'postgres';

export function createConnection(dbName: string){
  try {
    const db = postgres({
      host: process.env.DB_HOST || 'localhost',
      port: 9533,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: dbName,
      idle_timeout: 5,
      max_lifetime: 300,
      max: 100,
    });

    return db;
  } catch (e){
    console.error("Could not connect to database", e);
    process.exit(1);
  }
}
