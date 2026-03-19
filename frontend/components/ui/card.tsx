import { cn } from "@/lib/utils";

export function Card({ className, ...props }: any) {
  return (
    <div className={cn("rounded-xl border border-stone-200 bg-white/90 p-4 shadow-sm", className)} {...props} />
  );
}
