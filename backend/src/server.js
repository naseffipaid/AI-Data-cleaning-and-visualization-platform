import app from './app.js';
import { env } from './config/env.js';
import { checkDbConnection } from './db/pool.js';

async function startServer() {
  await checkDbConnection();

  app.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});