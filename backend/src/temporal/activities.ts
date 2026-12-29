import axios from 'axios';
import { Context } from '@temporalio/activity';
import { HotelItem, SearchRequest } from '../types';
const PORT = process.env.PORT || '3001';
const BASE_URL = process.env.SUPPLIER_BASE_URL || `http://localhost:${PORT}`;

export async function fetchSupplierA(input: SearchRequest): Promise<HotelItem[]> {
  const signal = Context.current().cancellationSignal;
  const response = await axios.get<HotelItem[]>(`${BASE_URL}/supplierA/hotels`, {
    params: {
      city: input.city,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      mode: input.modeA || 'normal',
    },
    signal,
  });
  return response.data;
}

export async function fetchSupplierB(input: SearchRequest): Promise<HotelItem[]> {
  const signal = Context.current().cancellationSignal;
  const response = await axios.get<HotelItem[]>(`${BASE_URL}/supplierB/hotels`, {
    params: {
      city: input.city,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      mode: input.modeB || 'normal',
    },
    signal,
  });
  return response.data;
}