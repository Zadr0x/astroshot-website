"use client";

import { useState } from "react";

export default function PreviewVideo({ src, poster, className }: { src: string; poster?: string; className: string }) {
  const [status, setStatus] = useState<"idle" | "buffering" | "error">("idle");
  const [attempt, setAttempt] = useState(0);
  return (
    <div className="relative bg-black">
      <video
        key={attempt}
        src={src}
        poster={poster}
        className={className}
        controls
        playsInline
        preload="metadata"
        onWaiting={(event) => { if (!event.currentTarget.paused) setStatus("buffering"); }}
        onPlaying={() => setStatus("idle")}
        onPause={() => setStatus((state) => state === "error" ? state : "idle")}
        onError={() => setStatus("error")}
      />
      {status === "buffering" && (
        <p role="status" className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 rounded-lg bg-black/80 px-3 py-2 text-sm text-white">Buffering…</p>
      )}
      {status === "error" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/75">
          <button type="button" className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-black" onClick={() => { setStatus("idle"); setAttempt((value) => value + 1); }}>Retry video</button>
        </div>
      )}
    </div>
  );
}
