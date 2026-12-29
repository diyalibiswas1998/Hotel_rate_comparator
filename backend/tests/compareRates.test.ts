import { selectCheapestHotel } from '../src/utils/compareRates';

describe('selectCheapestHotel', () => {
  test('returns Supplier A when A is cheaper', () => {
    const result = selectCheapestHotel(
      [{ hotelId: 'A1', name: 'Alpha', price: 100 }],
      [{ hotelId: 'B1', name: 'Beta', price: 150 }]
    );
    expect(result).toEqual({
      hotelId: 'A1',
      name: 'Alpha',
      price: 100,
      supplier: 'Supplier A',
    });
  });

  test('returns Supplier B when B is cheaper', () => {
    const result = selectCheapestHotel(
      [{ hotelId: 'A1', name: 'Alpha', price: 150 }],
      [{ hotelId: 'B1', name: 'Beta', price: 90 }]
    );
    expect(result?.supplier).toBe('Supplier B');
    expect(result?.price).toBe(90);
  });

  test('picks Supplier A deterministically on a tie', () => {
    const result = selectCheapestHotel(
      [{ hotelId: 'A1', name: 'Alpha', price: 120 }],
      [{ hotelId: 'B1', name: 'Beta', price: 120 }]
    );
    expect(result?.supplier).toBe('Supplier A');
  });

  test('returns available result when one supplier is empty', () => {
    const result = selectCheapestHotel(
      [],
      [{ hotelId: 'B1', name: 'Beta', price: 130 }]
    );
    expect(result?.hotelId).toBe('B1');
  });

  test('returns null when both suppliers are empty', () => {
    expect(selectCheapestHotel([], [])).toBeNull();
  });
});