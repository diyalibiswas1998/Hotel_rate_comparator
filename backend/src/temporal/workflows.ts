import {
  proxyActivities,
  ActivityCancellationType,
  ApplicationFailure,
  isCancellation,
  CancellationScope,
} from '@temporalio/workflow';
import type * as activities from './activities';
import { selectCheapestHotel } from '../utils/compareRates';
import { SearchRequest, SearchResponse } from '../types';

const { fetchSupplierA, fetchSupplierB } = proxyActivities<typeof activities>({
  startToCloseTimeout: '5 seconds',
  scheduleToCloseTimeout: '5 seconds',
  cancellationType: ActivityCancellationType.TRY_CANCEL,
  retry: {
    maximumAttempts: 3, // Allows 2 failures before succeeding on attempt 3
    initialInterval: '500ms',
    backoffCoefficient: 1,
  },
});

export async function compareHotelRates(
  input: SearchRequest
): Promise<SearchResponse> {
  // Check if the workflow was already canceled before starting work
  if (CancellationScope.current().consideredCancelled) {
    throw ApplicationFailure.nonRetryable('Search cancelled by user');
  }

  // Call Supplier A and Supplier B in parallel (fan out)
  const [resultA, resultB] = await Promise.allSettled([
    fetchSupplierA(input),
    fetchSupplierB(input),
  ]);

  // If the user canceled mid-way, stop gracefully
  const cancelledA = resultA.status === 'rejected' && isCancellation(resultA.reason);
  const cancelledB = resultB.status === 'rejected' && isCancellation(resultB.reason);
  if (cancelledA && cancelledB) {
    throw resultA.reason;
  }

  const aFailed = resultA.status === 'rejected';
  const bFailed = resultB.status === 'rejected';

  // If both suppliers failed or timed out, return a clear error
  if (aFailed && bFailed) {
    throw ApplicationFailure.nonRetryable(
      'Both hotel suppliers failed to respond'
    );
  }

  const aHotels = resultA.status === 'fulfilled' ? resultA.value : [];
  const bHotels = resultB.status === 'fulfilled' ? resultB.value : [];

  const bestRate = selectCheapestHotel(aHotels, bHotels);

  if (!bestRate) {
    return { message: 'No hotels found' };
  }

  return { bestRate };
}