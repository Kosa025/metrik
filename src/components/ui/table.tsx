import { cn } from "@/lib/utils";
export function Table({className,...props}:React.TableHTMLAttributes<HTMLTableElement>) { return <table className={cn("w-full text-sm",className)} {...props}/>; }
export function TableRow(props:React.HTMLAttributes<HTMLTableRowElement>) { return <tr {...props}/>; }
export function TableCell(props:React.TdHTMLAttributes<HTMLTableCellElement>) { return <td {...props}/>; }