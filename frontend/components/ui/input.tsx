import { cn } from "@/lib/utils";

export function Input({ className, ...props }: any) {
  return (
    <input
      className={cn(
        "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none ring-brand focus:ring-2",
        className
      )}
      {...props}
    />
  );
}
