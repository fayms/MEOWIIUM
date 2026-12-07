import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-border bg-secondary text-secondary-foreground",
        outline: "border-border bg-card text-foreground",
        teal: "border-[#b5dfd8] bg-[#e6f5f2] text-[#0c5c55]",
        terracotta: "border-[#ecc9b7] bg-[#fdf0e8] text-[#9b4924]",
        crimson: "border-[#f3c3c1] bg-[#fdeceb] text-[#b42923]",
        amber: "border-[#efd8a8] bg-[#fef7e6] text-[#94620a]",
        indigo: "border-[#c8d4f4] bg-[#eef2fe] text-[#324ea8]",
        emerald: "border-[#b8e4c9] bg-[#eaf8ef] text-[#17683a]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
