import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';


import authRoutes from './routes/authRoutes.js';
import accountRoutes from './routes/accountRoutes.js';
import beneficiaryRoutes from './routes/beneficiaryRoutes.js';
import transferRoutes from './routes/transferRoutes.js';
import statementRoutes from './routes/statementRoutes.js';
import { authenticateJWT } from './middlewares/authMiddleware.js';
import { errorHandler } from './middlewares/errorHandler.js';
import queueRoutes from './routes/queueRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import reconciliationRoutes from './routes/reconciliationRoutes.js';


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const swaggerDocument = YAML.load(path.join(__dirname, '../docs/openapi.yaml'));

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get(['/health', '/api/health'], (req, res) => {
  res.json({ status: 'OK', service: 'fincore-financial-api' });
});

app.get('/api/openapi.json', (req, res) => {
  res.status(200).json(swaggerDocument);
});
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
  customSiteTitle: 'FinCore API Portal — Swagger UI',
}));

app.use('/api/auth', authRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/beneficiaries', beneficiaryRoutes);
app.use('/api', transferRoutes);
app.use('/api/statements', statementRoutes);
app.use('/api/queue', queueRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reconciliation', reconciliationRoutes);

app.use(errorHandler);

export default app;