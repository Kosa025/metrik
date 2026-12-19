import { cn } from "@/lib/utils";
export function Tabs({className,...props}:React.HTMLAttributes<HTMLDivElement>) { return <div className={cn("flex gap-2",className)} {...props}/>; }