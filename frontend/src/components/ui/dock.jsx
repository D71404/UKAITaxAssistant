import * as React from "react"
import { useRef, useState } from "react"
import { cn } from "@/lib/utils"

const scaleValue = function (value, from, to) {
  const scale = (to[1] - to[0]) / (from[1] - from[0])
  const capped = Math.min(from[1], Math.max(from[0], value)) - from[0]
  return Math.floor(capped * scale + to[0])
}

export function DockIcon({
  className,
  src,
  name,
  onClick,
  children,
  iconSize = 48,
  isActive,
}) {
  return (
    <li
      style={{
        "--icon-size": `${iconSize}px`,
      }}
      onClick={onClick}
      className={cn(
        "dock-icon group/li flex cursor-pointer items-center justify-center transition-all duration-150 ease-out",
        "h-[var(--icon-size)] w-[var(--icon-size)]",
        "hover:-mt-6 hover:h-[72px] hover:w-[72px]",
        "[&_img]:object-contain",
        className
      )}
    >
      <div
        className={cn(
          "group/a relative aspect-square w-full rounded-xl p-2",
          "border border-gray-200 bg-gradient-to-t from-neutral-100 to-white",
          "shadow-[rgba(0,_0,_0,_0.05)_0px_1px_0px_inset]",
          "after:absolute after:inset-0 after:rounded-[inherit] after:shadow-md after:shadow-zinc-800/10",
          isActive && "ring-2 ring-[#00723f] ring-offset-1"
        )}
      >
        <span className={cn(
          "absolute top-[-40px] left-1/2 -translate-x-1/2 rounded-md z-50",
          "border border-gray-200 bg-gradient-to-t from-neutral-100 to-white",
          "p-1 px-2 text-xs whitespace-nowrap text-[#0f0f10]",
          "opacity-0 transition-opacity duration-200 group-hover/li:opacity-100",
          "shadow-sm pointer-events-none"
        )}>
          {name}
        </span>
        {src ? (
          <img
            src={src}
            alt={name}
            className="h-full w-full rounded-[inherit]"
          />
        ) : (
          <div className={cn(
            "h-full w-full rounded-[inherit] flex items-center justify-center",
            isActive ? "text-[#00723f]" : "text-[#0f0f10]"
          )}>
            {children}
          </div>
        )}
      </div>
    </li>
  )
}

export function Dock({
  className,
  children,
  iconSize = 48,
}) {
  const [offsets, setOffsets] = useState({ left: 0, right: 0 })
  const maxAdditionalSize = 5

  const handleMouseMove = (e) => {
    const target = e.target.closest('.dock-icon')
    if (!target) return
    
    const mousePos = e.clientX
    const iconPosLeft = target.getBoundingClientRect().left
    const iconWidth = target.getBoundingClientRect().width

    const cursorDistance = (mousePos - iconPosLeft) / iconWidth
    const offsetPixels = scaleValue(
      cursorDistance,
      [0, 1],
      [maxAdditionalSize * -1, maxAdditionalSize]
    )

    setOffsets({
      left: offsetPixels * -1,
      right: offsetPixels,
    })
  }

  const handleMouseLeave = () => {
    setOffsets({ left: 0, right: 0 })
  }

  return (
    <>
      <style>
        {`
          .dock-nav .dock-icon:hover + .dock-icon {
            width: calc(48px * 1.33 + ${offsets.right}px) !important;
            height: calc(48px * 1.33 + ${offsets.right}px) !important;
            margin-top: calc(48px * -0.33 + ${offsets.right * -1}px);
          }

          .dock-nav .dock-icon:hover + .dock-icon + .dock-icon {
            width: calc(48px * 1.17 + ${offsets.right}px) !important;
            height: calc(48px * 1.17 + ${offsets.right}px) !important;
            margin-top: calc(48px * -0.17 + ${offsets.right * -1}px);
          }

          .dock-nav .dock-icon:has(+ .dock-icon:hover) {
            width: calc(48px * 1.33 + ${offsets.left}px) !important;
            height: calc(48px * 1.33 + ${offsets.left}px) !important;
            margin-top: calc(48px * -0.33 + ${offsets.left * -1}px);
          }

          .dock-nav .dock-icon:has(+ .dock-icon + .dock-icon:hover) {
            width: calc(48px * 1.17 + ${offsets.left}px) !important;
            height: calc(48px * 1.17 + ${offsets.left}px) !important;
            margin-top: calc(48px * -0.17 + ${offsets.left * -1}px);
          }
        `}
      </style>
      <nav 
        role="navigation" 
        aria-label="Main Dock" 
        className="dock-nav dock-container fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 safe-area-bottom"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <ul
          className={cn(
            "flex items-end gap-2 sm:gap-3 rounded-2xl px-3 sm:px-4 py-2 sm:py-3",
            "border border-gray-200 bg-white/95 backdrop-blur-md",
            "shadow-xl shadow-zinc-900/10",
            className
          )}
        >
          {children}
        </ul>
      </nav>
    </>
  )
}

export default Dock
