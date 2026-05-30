import 'dotenv/config';

const requiredDbVars = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const missingDbVars = requiredDbVars.filter((key) => !process.env[key]);

if (missingDbVars.length > 0) {
  throw new Error(`Missing required .env values: ${missingDbVars.join(', ')}`);
}

if (!process.env.JWT_ACCESS_SECRET) {
  throw new Error('Missing required .env value: JWT_ACCESS_SECRET');
}

if (!process.env.GOOGLE_CLIENT_ID) {
  throw new Error('Missing required .env value: GOOGLE_CLIENT_ID');
}

const bcryptSaltRounds = Number(process.env.BCRYPT_SALT_ROUNDS ?? 10);

if (!Number.isInteger(bcryptSaltRounds) || bcryptSaltRounds < 8) {
  throw new Error('BCRYPT_SALT_ROUNDS must be an integer >= 8');
}

const corsOriginRaw = process.env.CORS_ORIGIN ?? '*';
const corsOrigins =
  corsOriginRaw.trim() === '*'
    ? '*'
    : corsOriginRaw
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 5000),
  trustProxy: process.env.TRUST_PROXY === 'true',

  dbHost: process.env.DB_HOST,
  dbPort: Number(process.env.DB_PORT),
  dbName: process.env.DB_NAME,
  dbUser: process.env.DB_USER,
  dbPassword: process.env.DB_PASSWORD,

  corsOrigins,
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET,
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '1d',
  bcryptSaltRounds,
  googleClientId: process.env.GOOGLE_CLIENT_ID,
};