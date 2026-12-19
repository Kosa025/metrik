import { cn } from "@/lib/utils";
export function Separator({className,...props}:React.HTMLAttributes<HTMLHRElement>) { return <hr className={cn("border-zinc-200",className)} {...props}/>; }