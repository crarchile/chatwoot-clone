import * as React from "react"
import { cn } from "@/lib/utils"

function ScrollArea({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("relative overflow-hidden", className)}
      {...props}
    >
      <div
        className="h-full w-full rounded-[inherit] overflow-y-auto"
        style={{
          maskImage: 'linear-gradient(to bottom, transparent, black 5%, black 95%, transparent)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent, black 5%, black 95%, transparent)',
        }}
      >
        {children}
      </div>
    </div>
  )
}

export { ScrollArea }
