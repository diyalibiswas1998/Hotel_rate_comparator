import { TestWorkflowEnvironment } from '@temporalio/testing';
import { Worker } from '@temporalio/worker';
import { Context } from '@temporalio/activity';
import { compareHotelRates } from '../src/temporal/workflows';
import { SearchRequest } from '../src/types';

jest.setTimeout(30000);

const sampleInput: SearchRequest = {
  city: 'Mumbai',
  checkIn: '2026-07-10',
  checkOut: '2026-07-12',
};

describe('compareHotelRates workflow scenarios', () => {
  let testEnv: TestWorkflowEnvironment;

  beforeAll(async () => {
    testEnv = await TestWorkflowEnvironment.createTimeSkipping();
  });

  afterAll(async () => {
    await testEnv?.teardown();
  });

  async function runWithActivities(activities: Record<string, any>) {
    const { client, nativeConnection } = testEnv;
    const taskQueue = `test-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const worker = await Worker.create({
      connection: nativeConnection,
      taskQueue,
      workflowsPath: require.resolve('../src/temporal/workflows'),
      activities,
    });

    return worker.runUntil(
      client.workflow.execute(compareHotelRates, {
        taskQueue,
        workflowId: `wf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        args: [sampleInput],
      })
    );
  }

  // --- BASIC SCENARIOS (7) ---

  test('1. Supplier A cheaper returns A', async () => {
    const res = await runWithActivities({
      fetchSupplierA: async () => [{ hotelId: 'A1', name: 'Hotel A', price: 90 }],
      fetchSupplierB: async () => [{ hotelId: 'B1', name: 'Hotel B', price: 140 }],
    });
    expect(res.bestRate?.supplier).toBe('Supplier A');
    expect(res.bestRate?.price).toBe(90);
  });

  test('2. Supplier B cheaper returns B', async () => {
    const res = await runWithActivities({
      fetchSupplierA: async () => [{ hotelId: 'A1', name: 'Hotel A', price: 140 }],
      fetchSupplierB: async () => [{ hotelId: 'B1', name: 'Hotel B', price: 80 }],
    });
    expect(res.bestRate?.supplier).toBe('Supplier B');
    expect(res.bestRate?.price).toBe(80);
  });

  test('3. Same rate picks Supplier A deterministically', async () => {
    const res = await runWithActivities({
      fetchSupplierA: async () => [{ hotelId: 'A1', name: 'Hotel A', price: 110 }],
      fetchSupplierB: async () => [{ hotelId: 'B1', name: 'Hotel B', price: 110 }],
    });
    expect(res.bestRate?.supplier).toBe('Supplier A');
  });

  test('4. Supplier A fails, B succeeds returns B', async () => {
    const res = await runWithActivities({
      fetchSupplierA: async () => {
        throw new Error('Supplier A down');
      },
      fetchSupplierB: async () => [{ hotelId: 'B1', name: 'Hotel B', price: 120 }],
    });
    expect(res.bestRate?.supplier).toBe('Supplier B');
  });

  test('5. Both suppliers fail returns error', async () => {
    await expect(
      runWithActivities({
        fetchSupplierA: async () => {
          throw new Error('A down');
        },
        fetchSupplierB: async () => {
          throw new Error('B down');
        },
      })
    ).rejects.toThrow();
  });

  test('6. One returns empty uses available result', async () => {
    const res = await runWithActivities({
      fetchSupplierA: async () => [],
      fetchSupplierB: async () => [{ hotelId: 'B1', name: 'Hotel B', price: 130 }],
    });
    expect(res.bestRate?.hotelId).toBe('B1');
  });

  test('7. Both return empty returns "No hotels found"', async () => {
    const res = await runWithActivities({
      fetchSupplierA: async () => [],
      fetchSupplierB: async () => [],
    });
    expect(res.message).toBe('No hotels found');
    expect(res.bestRate).toBeUndefined();
  });

  // --- ADVANCED SCENARIOS (3) ---

  test('8. One supplier takes >5s times out and proceeds with the other', async () => {
    const res = await runWithActivities({
      fetchSupplierA: async () => {
        await Context.current().sleep(8000);
        return [{ hotelId: 'A1', name: 'Slow A', price: 50 }];
      },
      fetchSupplierB: async () => [{ hotelId: 'B1', name: 'Fast B', price: 125 }],
    });
    expect(res.bestRate?.supplier).toBe('Supplier B');
  });

  test('9. Supplier A fails 2x before succeeding on attempt 3', async () => {
    let attempts = 0;
    const res = await runWithActivities({
      fetchSupplierA: async () => {
        attempts += 1;
        if (attempts <= 2) {
          throw new Error(`Transient error ${attempts}`);
        }
        return [{ hotelId: 'A1', name: 'Recovered A', price: 75 }];
      },
      fetchSupplierB: async () => [{ hotelId: 'B1', name: 'Hotel B', price: 150 }],
    });
    expect(attempts).toBe(3);
    expect(res.bestRate?.supplier).toBe('Supplier A');
    expect(res.bestRate?.price).toBe(75);
  });

  test('10. User cancels request mid-way stops workflow gracefully', async () => {
    const { client, nativeConnection } = testEnv;
    const taskQueue = `test-cancel-${Date.now()}`;

    const worker = await Worker.create({
      connection: nativeConnection,
      taskQueue,
      workflowsPath: require.resolve('../src/temporal/workflows'),
      activities: {
        fetchSupplierA: async () => {
          await Context.current().sleep(10000);
          return [];
        },
        fetchSupplierB: async () => {
          await Context.current().sleep(10000);
          return [];
        },
      },
    });

    await worker.runUntil(async () => {
      const handle = await client.workflow.start(compareHotelRates, {
        taskQueue,
        workflowId: `wf-cancel-${Date.now()}`,
        args: [sampleInput],
      });
      await handle.cancel();
      await expect(handle.result()).rejects.toThrow();
      const desc = await handle.describe();
      expect(desc.status.name).toBe('CANCELLED');
    });
  });
});