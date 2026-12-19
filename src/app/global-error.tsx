"use client";
export default function GlobalError({reset}:{error:Error;reset:()=>void}) {
  return <html lang="en"><body><main style={{padding:32}}><h1>Unable to load Metrik</h1><p>Dashboard data is currently unavailable.</p><button onClick={reset}>Try again</button></main></body></html>;
}