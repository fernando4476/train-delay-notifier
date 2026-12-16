"use client";

import { useEffect, useState } from "react";

type Line = {
  line: string;
  disrupted: boolean;
  status: string;
  message: string;
};

type DelayEvent = {
  line: string;
  status: string;
  message: string;
  started_at: string;
  ended_at: string | null;
  ongoing: boolean;
};

async function fetchLines(): Promise<Line[]> {
  const res = await fetch("http://localhost:8000/lines");
  if (!res.ok) {
    throw new Error("Bad response from server");
  }
  return res.json();
}

async function fetchHistory(): Promise<DelayEvent[]> {
  const res = await fetch("http://localhost:8000/history");
  if (!res.ok) {
    throw new Error("Bad response from server");
  }
  return res.json();
}

function formatTokyo(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    timeZone: "Asia/Tokyo",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Home() {
  const [lines, setLines] = useState<Line[]>([]);
  const [history, setHistory] = useState<DelayEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = () => {
      Promise.all([fetchLines(), fetchHistory()])
        .then(([linesData, historyData]) => {
          setLines(linesData);
          setHistory(historyData);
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

      <h2 className="text-xl font-bold mt-8 mb-3">Recent disruptions</h2>
      {history.map((e) => (
        <div key={e.line + e.started_at} className="border-b p-3">
          <div className="flex justify-between items-center">
            <span className="font-semibold">{e.line}</span>
            <span>{e.status}</span>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Started {formatTokyo(e.started_at)} · {e.ongoing ? "Ongoing" : "Ended " + formatTokyo(e.ended_at!)}
          </p>
        </div>
      ))}
    </main>
  );
}