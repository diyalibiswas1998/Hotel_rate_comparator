import express from 'express';
import cors from 'cors';
import mockSuppliersRouter from './suppliers/mockSuppliers';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());
app.use(mockSuppliersRouter);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Backend server running at http://localhost:${PORT}`);
});