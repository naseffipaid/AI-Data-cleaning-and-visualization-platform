import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import { env } from './config/env.js';
import authRoutes from './modules/auth/auth.routes.js';
import accountsRoutes from './modules/accounts/accounts.routes.js';
import rbacRoutes from './modules/rbac/rbac.routes.js';
import adminAccountsRoutes from './modules/admin-accounts/admin-accounts.routes.js';
import { errorMiddleware } from './middleware/error.middleware.js';
import { notFoundMiddleware } from './middleware/notFound.middleware.js';
import workspacesRoutes from './modules/workspaces/workspaces.routes.js';
import filesRoutes from './modules/files/files.routes.js';

const app = express();

app.set("trust proxy", true);

if (env.trustProxy) {
  app.set('trust proxy', 1);
}

app.use(helmet());

app.use(
  cors({
    origin: env.corsOrigins === '*' ? true : env.corsOrigins,
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(env.nodeEnv === 'development' ? 'dev' : 'combined'));

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API is healthy',
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/accounts', accountsRoutes);
app.use('/api/v1/rbac', rbacRoutes);
app.use('/api/v1/admin', adminAccountsRoutes);
app.use('/api/v1/workspaces', workspacesRoutes);
app.use('/api/v1', filesRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;