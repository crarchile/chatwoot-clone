import * as React from "react"
import { cn, getInitials, generateColorFromString } from "@/lib/utils"

function Avatar({ className, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) {
  return (
    <div
      className={cn(
        "relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full",
        className
      )}
      {...props}
    />
  )
}

function AvatarImage({ className, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) {
  return (
    <img
      className={cn("aspect-square h-full w-full", className)}
      {...props}
    />
  )
}

function AvatarFallback({ className, children, name, ...props }: React.HTMLAttributes<HTMLDivElement> & { name?: string }) {
  const initials = name ? getInitials(name) : children
  const color = name ? generateColorFromString(name) : '#ccc'

  return (
    <div
      className={cn(
        "flex h-full w-full items-center justify-center rounded-full text-sm font-medium text-white",
        className
      )}
      style={{ backgroundColor: color }}
      {...props}
    >
      {initials}
    </div>
  )
}

export { Avatar, AvatarImage, AvatarFallback }
