export function Value({value}:{value:string|null|undefined}) {
  return value == null ? <span className="pill bg-zinc-800 text-zinc-400">Missing data</span> : <>{value}</>;
}
export function Pillar({pillar}:{pillar:string|null|undefined}) {
  const cls = pillar?.toLowerCase().replace(/ /g,"-");
  return pillar ? <span className={`pill ${["grow","protect","recover","data-check"].includes(cls ?? "") ? cls : "bg-zinc-800"}`}>{pillar}</span> : <Value value={null}/>;
}
