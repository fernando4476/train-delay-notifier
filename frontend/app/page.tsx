"use client"; // browser component: allows state, effects, timers

import { useEffect, useState } from "react";

// Shape of one row from /lines
type Line = {
  line: string;
  disrupted: boolean;
  status: string;
  message: string;
};

// Shape of one row from /history (times are UTC strings; ended_at is null while ongoing)
type DelayEvent = {
  line: string;
  status: string;
  message: string;
  started_at: string;
  ended_at: string | null;
  ongoing: boolean;
};

// Backend address: set NEXT_PUBLIC_API_URL when deployed; falls back to local
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// Fetch helpers: throw on a bad status so .catch() handles it
async function fetchLines(): Promise<Line[]> {
  const res = await fetch(`${API_URL}/lines`);
  if (!res.ok) {
    throw new Error("Bad response from server");
  }
  return res.json();
}

async function fetchHistory(): Promise<DelayEvent[]> {
  const res = await fetch(`${API_URL}/history`);
  if (!res.ok) {
    throw new Error("Bad response from server");
  }
  return res.json();
}

// UTC string → readable Tokyo time, e.g. "Dec 16, 02:38 PM"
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
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null); // null until the first successful load

  // Load both lists now, then every 60s; stop the timer when the page closes
  useEffect(() => {
    const load = () => {
      Promise.all([fetchLines(), fetchHistory()])
        .then(([linesData, historyData]) => {
          setLines(linesData);
          setHistory(historyData);
          setLastUpdated(new Date()); // record when this successful load happened
          setError(null);
        })
        .catch(() => setError("Can't reach the train data. Is the backend running?"));
    };

    load();
    const id = setInterval(load, 60000);
    return () => clearInterval(id);
  }, []);

  // Derived values: recalculated from lines on every render, so no extra state needed
  const disruptedCount = lines.filter((l) => l.disrupted).length;
  const sortedLines = [...lines].sort((a, b) => Number(b.disrupted) - Number(a.disrupted)); // disrupted first

  return (
    // Centered column, max ~670px wide
    <main className="mx-auto max-w-2xl p-6">
      <header className="mb-6 text-3xl text-center font-bold">
        <h1>Tokyo Train Status</h1>
        {/* Only show once we have a time; override the header's big bold text */}
        {lastUpdated && (
          <p className="text-sm font-normal text-gray-400">
            Updated {lastUpdated.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
          </p>
        )}
      </header>

      {error && <p className="mb-6 text-red-600">{error}</p>}

      {/* Summary banner: red if any line is disrupted, green otherwise */}
      <div className={`mb-6 rounded-xl p-4 font-semibold ${disruptedCount > 0 ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
        {disruptedCount > 0 ? disruptedCount + (disruptedCount === 1 ? " line" : " lines") + " disrupted" : "All lines running normally"}
      </div>

      {/* Lines: label, then a card holding one row per line */}
      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-400">Lines</h2>
        <div className="rounded-xl border border-gray-700">
          {sortedLines.map((l) => (
            // last:border-b-0 = no divider under the last row (the card's border is already there)
            <div key={l.line} className="border-b border-gray-700 p-3 last:border-b-0">
              {/* flex = name and badge side by side */}
              <div className="flex justify-between items-center">
                <span className="font-semibold">{l.line}</span>
                <span className={`rounded-full px-3 py-1 text-sm ${l.disrupted ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
                  {l.status}
                </span>
              </div>
              {/* Message only for disrupted lines */}
              {l.disrupted && <p className="mt-2 text-sm text-gray-500">{l.message}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* History: past and current disruptions */}
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-400">Recent disruptions</h2>
        <div className="rounded-xl border border-gray-700">
          {history.map((e) => (
            // A line can appear more than once, so key = line + start time
            <div key={e.line + e.started_at} className="border-b border-gray-700 p-3 last:border-b-0">
              <div className="flex justify-between items-center">
                <span className="font-semibold">{e.line}</span>
                <span>{e.status}</span>
              </div>
              <p className="mt-1 text-sm text-gray-500">
                Started {formatTokyo(e.started_at)} · {e.ongoing ? "Ongoing" : "Ended " + formatTokyo(e.ended_at!)}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
//we are on the last part finish it htis wee and work on fixing the styling 