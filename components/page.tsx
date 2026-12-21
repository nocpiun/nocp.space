import type React from "react";
import { cn } from "@/lib/utils";

export function Page({
  className,
  title,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  title: string
}) {
  return (
    <div className={cn(className, "pt-36 page-padding")} {...props}>
      <h1 className="mb-7 text-4xl font-bold">
        {title}
      </h1>

      <div className="space-y-4">
        {children}
      </div>
    </div>
  );
}
