import express from 'express';
import cors from 'cors';
import { initDatabase } from './db';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import customerRoutes from './routes/customers';
import supplierRoutes from './routes/suppliers';
import contractRoutes from './routes/contracts';
import projectRoutes from './routes/projects';
import productRoutes from './routes/products';

const app = express();
const PORT = process.env.PORT || 3001;

initDatabase();

app.use(cors({ origin: ['http://localhost:3000', 'http://localhost:5173'], credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use((req, _res, next) => { console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`); next(); });

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/contracts', contractRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/products', productRoutes);
app.get('/api/health', (_req, res) => { res.json({ status: 'ok', timestamp: new Date().toISOString() }); });

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => { console.log(`天开数智后台服务已启动: http://localhost:${PORT}`); });

export default app;
