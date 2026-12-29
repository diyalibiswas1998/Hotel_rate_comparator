import { Router, Request, Response } from 'express';
import { HotelItem, SupplierMode } from '../types';

const router = Router();

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function handleSupplierRequest(
  req: Request,
  res: Response,
  hotels: HotelItem[]
) {
  const mode = (req.query.mode as SupplierMode) || 'normal';

  if (mode === 'delay') {
    await sleep(1500); // 1.5s delay (under 5s timeout)
  } else if (mode === 'timeout') {
    await sleep(8000); // 8s delay (exceeds 5s timeout)
  } else if (mode === 'empty') {
    return res.json([]);
  } else if (mode === 'error') {
    return res.status(500).json({ error: 'Upstream supplier server error' });
  } else {
    await sleep(200); // Fast normal response
  }

  return res.json(hotels);
}

router.get('/supplierA/hotels', (req: Request, res: Response) => {
  const city = String(req.query.city || 'City');
  const hotels: HotelItem[] = [
    { hotelId: 'A-101', name: `${city} Grand Plaza`, price: 120 },
    { hotelId: 'A-102', name: `${city} Harbor Inn`, price: 155 },
  ];
  return handleSupplierRequest(req, res, hotels);
});

router.get('/supplierB/hotels', (req: Request, res: Response) => {
  const city = String(req.query.city || 'City');
  const hotels: HotelItem[] = [
    { hotelId: 'B-201', name: `${city} Central Suites`, price: 110 },
    { hotelId: 'B-202', name: `${city} Skyline Hotel`, price: 140 },
  ];
  return handleSupplierRequest(req, res, hotels);
});

export default router;