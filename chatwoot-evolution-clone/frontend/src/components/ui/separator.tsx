import * as React from "react"
import { cn } from "@/lib/utils"
import { Separator as RadixSeparator } from "@radix-ui/react-separator"

function Separator({ className, orientation = 'horizontal', ...props }: React.ComponentProps<typeof RadixSeparator>) {
  return (
    <RadixSeparator
      className={cn(
        "shrink-0 bg-border",
        orientation === 'horizontal' ? 'h-[1px] w-full' : 'h-full w-[1px]',
        className
      )}
      orientation={orientation}
      {...props}
    />
  )
}

export { Separator }
