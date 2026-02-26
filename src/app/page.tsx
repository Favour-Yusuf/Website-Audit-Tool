'use client';

import { useState } from 'react';
import UrlInput from '@/components/UrlInput';
import ResultsDisplay from '@/components/ResultsDisplay';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  const handleAudit = async (url: string) => {
    setLoading(true);
    setError('');
    setResults(null);

    try {
      const response = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) {
        throw new Error('Audit failed');
      }

      const data = await response.json();
      setResults(data);
    } catch (err) {
      setError('Failed to run audit. Please check the URL and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-8">
          Website Conversion Audit
        </h1>
        <UrlInput onAudit={handleAudit} isLoading={loading} />
        {loading && <LoadingSpinner />}
        {error && <div className="mt-6 text-red-600 text-center">{error}</div>}
        {results && <ResultsDisplay results={results} />}
      </div>
    </main>
  );
}