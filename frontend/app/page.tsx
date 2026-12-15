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
  return res.json();
}

export default function Home() {
  const [lines, setLines] = useState<Line[]>([]);

  useEffect(() => {
    fetchLines().then(setLines);
  }, []);

  return (
    <main>
      <h1>Tokyo Train Status</h1>
      {lines.map((l) => (
        <div key = {l.line} className="flex justify-between items-center border-b p-3">
          <span className="font-semibold">{l.line}</span>
          <span className={`rounded-full px-3 py-1 text-sm ${l.disrupted ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
            {l.status}
          </span>
        </div>
      ))}
    </main>
  );
}