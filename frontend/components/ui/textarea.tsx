import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }: any) {
  return (
    <textarea
      className={cn(
        "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none ring-brand focus:ring-2",
        className
      )}
      {...props}
    />
  );
}
