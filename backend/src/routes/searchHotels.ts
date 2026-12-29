import { Router, Request, Response } from 'express';
import { Connection, Client } from '@temporalio/client';
import { compareHotelRates } from '../temporal/workflows';
import { SearchRequest } from '../types';

const router = Router();

let clientPromise: Promise<Client> | null = null;

function getTemporalClient(): Promise<Client> {
  if (!clientPromise) {
    clientPromise = Connection.connect({
      address: process.env.TEMPORAL_ADDRESS || 'localhost:7233',
    }).then((connection) => new Client({ connection }));
  }
  return clientPromise;
}

router.post('/api/search-hotels', async (req: Request, res: Response) => {
  const { city, checkIn, checkOut, modeA, modeB } = req.body as SearchRequest;

  if (!city || !checkIn || !checkOut) {
    return res.status(400).json({
      error: 'Please provide city, checkIn, and checkOut.',
    });
  }

  try {
    const client = await getTemporalClient();
    const workflowId = `hotel-search-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}`;

    const handle = await client.workflow.start(compareHotelRates, {
      taskQueue: 'hotel-search',
      workflowId,
      args: [{ city, checkIn, checkOut, modeA, modeB }],
    });

    // Stop the Temporal workflow gracefully if the user cancels mid-way
    res.on('close', () => {
      if (!res.writableEnded) {
        handle.cancel().catch(() => {});
      }
    });

    const result = await handle.result();
    return res.json(result);
  } catch (err: any) {
    if (res.headersSent) return;
    const message = err?.message || 'Failed to compare hotel rates';
    return res.status(502).json({ error: message });
  }
});

export default router;