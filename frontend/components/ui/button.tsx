import { cn } from "@/lib/utils";

type ButtonProps = {
  className?: string;
  variant?: "default" | "outline" | "danger";
  [key: string]: any;
};

export function Button({ className, variant = "default", ...props }: ButtonProps) {
  const variants = {
    default: "bg-brand text-white hover:opacity-90",
    outline: "bg-transparent border border-brand text-brand hover:bg-brand/10",
    danger: "bg-red-600 text-white hover:bg-red-700"
  };

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-60",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
