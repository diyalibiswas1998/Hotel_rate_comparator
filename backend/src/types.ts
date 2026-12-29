export interface HotelItem {
  hotelId: string;
  name: string;
  price: number;
}

export interface SearchRequest {
  city: string;
  checkIn: string;
  checkOut: string;
  modeA?: SupplierMode;
  modeB?: SupplierMode;
}

export type SupplierMode = 'normal' | 'delay' | 'timeout' | 'empty' | 'error';

export type SupplierName = 'Supplier A' | 'Supplier B';

export interface BestRateResult {
  hotelId: string;
  name: string;
  price: number;
  supplier: SupplierName;
}

export interface SearchResponse {
  bestRate?: BestRateResult;
  message?: string;
}