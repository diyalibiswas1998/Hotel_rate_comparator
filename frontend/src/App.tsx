
import { useRef, useState, type FormEvent } from 'react';

interface BestRate {
  hotelId: string;
  name: string;
  price: number;
  supplier: string;
}

interface SearchResponse {
  bestRate?: BestRate;
  message?: string;
  error?: string;
}
const API_BASE = import.meta.env.VITE_API_URL || '';
export default function App() {
  const [city, setCity] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [error, setError] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch(`${API_BASE}/api/search-hotels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city, checkIn, checkOut }),
        signal: controller.signal,
      });

      const data: SearchResponse = await response.json();

      if (!response.ok) {
        setError(data.error || 'Something went wrong while searching.');
        return;
      }

      setResult(data);
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setError('Search cancelled.');
      } else {
        setError('Unable to reach the backend server.');
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  }

  function handleCancel() {
    abortRef.current?.abort();
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100vw',
        backgroundImage:
          'linear-gradient(rgba(15, 23, 42, 0.45), rgba(15, 23, 42, 0.55)), url("/bg.jpg")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        boxSizing: 'border-box',
        fontFamily: 'sans-serif',
      }}
    >
      <main
        style={{
          width: '100%',
          maxWidth: 460,
          background: 'rgba(15, 23, 42, 0.72)',
          backdropFilter: 'blur(8px)',
          color: '#ffffff',
          padding: 28,
          borderRadius: 12,
          border: '1px solid rgba(255, 255, 255, 0.2)',
          textAlign: 'left',
        }}
      >
        <h1 style={{ lineHeight: 1.2, marginTop: 0, marginBottom: 20, fontSize: 32 }}>
          Hotel Rate Comparator
        </h1>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
          <label>
            City
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Mumbai"
              required
              style={{ display: 'block', width: '100%', padding: 10, marginTop: 4, boxSizing: 'border-box', borderRadius: 6, border: '1px solid rgba(255,255,255,0.3)' }}
            />
          </label>

          <label>
            Check-in Date
            <input
              type="date"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              required
              style={{ display: 'block', width: '100%', padding: 10, marginTop: 4, boxSizing: 'border-box', borderRadius: 6, border: '1px solid rgba(255,255,255,0.3)' }}
            />
          </label>

          <label>
            Check-out Date
            <input
              type="date"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              required
              style={{ display: 'block', width: '100%', padding: 10, marginTop: 4, boxSizing: 'border-box', borderRadius: 6, border: '1px solid rgba(255,255,255,0.3)' }}
            />
          </label>

          <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
            <button
              type="submit"
              disabled={loading}
              style={{ padding: '10px 18px', borderRadius: 6, cursor: 'pointer', fontWeight: 600 }}
            >
              {loading ? 'Searching...' : 'Search Best Rate'}
            </button>
            {loading && (
              <button
                type="button"
                onClick={handleCancel}
                style={{ padding: '10px 18px', borderRadius: 6, cursor: 'pointer' }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {loading && <p style={{ marginTop: 14 }}>Checking suppliers in parallel for the best rate...</p>}

        {error && (
          <p style={{ color: '#fecaca', background: 'rgba(185, 28, 28, 0.35)', padding: 12, borderRadius: 6, marginTop: 16 }}>
            {error}
          </p>
        )}

        {result?.bestRate && (
          <div style={{ marginTop: 20, padding: 16, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 8 }}>
            <h2 style={{ marginTop: 0, marginBottom: 10 }}>Best Rate Found</h2>
            <p style={{ margin: '4px 0' }}><strong>Hotel:</strong> {result.bestRate.name}</p>
            <p style={{ margin: '4px 0' }}><strong>Price:</strong> ${result.bestRate.price}</p>
            <p style={{ margin: '4px 0' }}><strong>Supplier:</strong> {result.bestRate.supplier}</p>
          </div>
        )}

        {result?.message && !result.bestRate && (
          <p style={{ marginTop: 20, padding: 12, background: 'rgba(255,255,255,0.12)', borderRadius: 6 }}>
            {result.message}
          </p>
        )}
      </main>
    </div>
  );
}