import React, { useState } from 'react';

export default function App() {
  const [repoUrl, setRepoUrl] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const analyze = async () => {
  setLoading(true);
  setError(null);
  setResult(null);

  if (!repoUrl) {
    setError('Please enter a repo URL');
    setLoading(false);
    return;
  }

  try {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ repoUrl }),
    });

    const data = await res.json();

    if (res.ok) {
      setResult(data.summary); // show only the summary
    } else {
      setError(data.error || 'Analysis failed');
    }
  } catch (e) {
    console.error(e);
    setError('Failed to analyze repo');
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="min-h-screen bg-pink-200 flex items-center justify-center p-6">
      {/* MAIN CARD */}
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl p-8 space-y-6">
        {/* Header area (inside main card) */}
        <div className="flex items-center gap-4">
          <img src="/sentient-logo.png" alt="Sentient" className="h-12 w-12 object-contain"/>
          <div>
            <h1 className="text-2xl font-bold">Dobby Repo Analyzer</h1>
            <p className="text-sm text-gray-500">powered by Dobby 70B model</p>
          </div>
        </div>

        <p className="text-gray-700">Paste any GitHub repository URL and get a professional summary in seconds.</p>

        {/* Input row */}
        <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-lg">
          <img src="/dobby-logo.png" alt="Dobby" className="h-10 w-10"/>
          <input
            type="text"
            placeholder="Paste GitHub repo URL here..."
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            className="flex-grow border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-pink-400"
          />
          <button
            onClick={analyze}
            disabled={!repoUrl || loading}
            className="bg-pink-500 text-white px-4 py-2 rounded-lg disabled:opacity-50"
          >
            {loading ? 'Analyzing...' : 'Analyze'}
          </button>
        </div>

        {/* Result card inside main card */}
        {error && <div className="bg-red-100 text-red-700 p-3 rounded-lg">{error}</div>}
        {result && (
          <div className="bg-gray-50 p-4 rounded-lg max-h-72 overflow-auto">
            <pre className="whitespace-pre-wrap text-sm">{JSON.stringify(result, null, 2)}</pre>
          </div>
        )}

        {/* Footer inside main card */}
        <div className="flex items-center gap-2">
          <img src="/x-logo.png" alt="X" className="h-6 w-6"/>
          <span className="text-gray-700">Made by @Prith_boy</span>
        </div>
      </div>
    </div>
  );
}
