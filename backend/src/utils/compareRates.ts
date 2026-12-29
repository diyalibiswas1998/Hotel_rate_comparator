import { BestRateResult, HotelItem } from '../types';

export function selectCheapestHotel(
  supplierAHotels: HotelItem[],
  supplierBHotels: HotelItem[]
): BestRateResult | null {
  const combined: BestRateResult[] = [
    ...supplierAHotels.map((h) => ({ ...h, supplier: 'Supplier A' as const })),
    ...supplierBHotels.map((h) => ({ ...h, supplier: 'Supplier B' as const })),
  ];

  if (combined.length === 0) {
    return null;
  }

  // Sort by lowest price; if tied, pick Supplier A deterministically
  combined.sort((a, b) => {
    if (a.price !== b.price) {
      return a.price - b.price;
    }
    return a.supplier === 'Supplier A' ? -1 : 1;
  });

  return combined[0];
}