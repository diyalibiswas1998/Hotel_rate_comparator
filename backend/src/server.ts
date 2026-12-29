import express from 'express';
import cors from 'cors';
import mockSuppliersRouter from './suppliers/mockSuppliers';
import searchHotelsRouter from './routes/searchHotels';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors());
app.use(express.json());
app.use(mockSuppliersRouter);
app.use(searchHotelsRouter);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Backend server running at http://localhost:${PORT}`);
});