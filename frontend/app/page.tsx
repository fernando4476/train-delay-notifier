"use client";

import { useEffect, useState } from "react";

type Line = {
  line: string;
  disrupted: boolean;
  status: string;
  message: string;
};

async function fetchLines(): Promise<Line[]> {
  const res = await fetch("http://localhost:8000/lines");
  if (!res.ok) {
    throw new Error("Bad response from server");
  }
  return res.json();
}

export default function Home() {
  const [lines, setLines] = useState<Line[]>([]);
  const [error, setError] = useState<string | null>(null);

    useEffect(() => {
    const load = () => {
      fetchLines()
        .then((data) => {
          setLines(data);
          setError(null);
        })
        .catch(() => setError("Can't reach the train data. Is the backend running?"));
    };

    load();
    const id = setInterval(load, 60000);
    return () => clearInterval(id);
  }, []);


    return (
    <main>
      <h1>Tokyo Train Status</h1>
      {error && <p className="text-red-600">{error}</p>}
      {lines.map((l) => (
        <div key={l.line} className="border-b p-3">
          <div className="flex justify-between items-center">
            <span className="font-semibold">{l.line}</span>
            <span className={`rounded-full px-3 py-1 text-sm ${l.disrupted ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
              {l.status}
            </span>
          </div>
          {l.disrupted && <p className="mt-2 text-sm text-gray-500">{l.message}</p>}
        </div>
      ))}
    </main>
  );
}