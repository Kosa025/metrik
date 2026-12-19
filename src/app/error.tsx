"use client";
export default function ErrorPage({reset}:{error:Error;reset:()=>void}) { return <section className="panel p-8"><h2 className="font-semibold">Unable to load Metrik</h2><p className="muted my-3">Dashboard data is currently unavailable.</p><button className="primary" onClick={reset}>Try again</button></section>; }
