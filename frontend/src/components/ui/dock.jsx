"use client"

import * as React from "react"
import { useRef } from "react"
import { cn } from "@/lib/utils"

const scaleValue = function (value, from, to) {
  const scale = (to[1] - to[0]) / (from[1] - from[0])
  const capped = Math.min(from[1], Math.max(from[0], value)) - from[0]
  return Math.floor(capped * scale + to[0])
}

export function DockIcon({
  className,
  icon: Icon,
  onClick,
  name,
  isActive,
  isAddButton,
  handleIconHover,
  iconSize,
}) {
  const ref = useRef(null)

  return (
    <li
      ref={ref}
      style={{
        transition: "width, height, margin-top, cubic-bezier(0.25, 1, 0.5, 1) 150ms",
        "--icon-size": `${iconSize}px`,
      }}
      onMouseMove={handleIconHover}
      onClick={onClick}
      className={cn(
        "icon group/li flex cursor-pointer items-center justify-center px-[calc(var(--icon-size)*0.075)]",
        "h-[var(--icon-size)] w-[var(--icon-size)]",
        "hover:-mt-[calc(var(--icon-size)/2)] hover:h-[calc(var(--icon-size)*1.5)] hover:w-[calc(var(--icon-size)*1.5)]",
        "[&:hover+.icon]:w-[calc(var(--icon-size)*1.33)] [&:hover+.icon]:h-[calc(var(--icon-size)*1.33)] [&:hover+.icon]:-mt-[calc(var(--icon-size)*0.33)]",
        "[&:hover+.icon+.icon]:w-[calc(var(--icon-size)*1.17)] [&:hover+.icon+.icon]:h-[calc(var(--icon-size)*1.17)] [&:hover+.icon+.icon]:-mt-[calc(var(--icon-size)*0.17)]",
        "[&:has(+.icon:hover)]:w-[calc(var(--icon-size)*1.33)] [&:has(+.icon:hover)]:h-[calc(var(--icon-size)*1.33)] [&:has(+.icon:hover)]:-mt-[calc(var(--icon-size)*0.33)]",
        "[&:has(+.icon+.icon:hover)]:w-[calc(var(--icon-size)*1.17)] [&:has(+.icon+.icon:hover)]:h-[calc(var(--icon-size)*1.17)] [&:has(+.icon+.icon:hover)]:-mt-[calc(var(--icon-size)*0.17)]",
        className
      )}
    >
      <div
        className={cn(
          "group/a relative aspect-square w-full rounded-xl p-2 transition-all duration-200",
          "flex items-center justify-center",
          isAddButton
            ? "bg-[#066c3a] shadow-lg shadow-[#066c3a]/30"
            : isActive
            ? "bg-[#1e6fb8] shadow-lg shadow-[#1e6fb8]/30"
            : "bg-gradient-to-t from-gray-100 to-white border border-gray-200 shadow-sm hover:shadow-md"
        )}
      >
        {/* Tooltip */}
        <span className={cn(
          "absolute -top-10 left-1/2 -translate-x-1/2 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap",
          "opacity-0 transition-opacity duration-200 group-hover/li:opacity-100 pointer-events-none",
          "bg-gray-900 text-white shadow-lg"
        )}>
          {name}
        </span>
        
        {/* Icon */}
        {Icon && (
          <Icon className={cn(
            "w-6 h-6 transition-transform duration-200",
            isAddButton || isActive ? "text-white" : "text-gray-600"
          )} />
        )}
        
        {/* Active indicator dot */}
        {isActive && !isAddButton && (
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#1e6fb8]" />
        )}
      </div>
    </li>
  )
}

export function Dock({
  className,
  children,
  maxAdditionalSize = 5,
  iconSize = 50,
}) {
  const dockRef = useRef(null)

  const handleIconHover = React.useCallback((e) => {
    if (!dockRef.current) return
    const mousePos = e.clientX
    const iconPosLeft = e.currentTarget.getBoundingClientRect().left
    const iconWidth = e.currentTarget.getBoundingClientRect().width

    const cursorDistance = (mousePos - iconPosLeft) / iconWidth
    const offsetPixels = scaleValue(
      cursorDistance,
      [0, 1],
      [maxAdditionalSize * -1, maxAdditionalSize]
    )

    dockRef.current.style.setProperty(
      "--dock-offset-left",
      `${offsetPixels * -1}px`
    )

    dockRef.current.style.setProperty(
      "--dock-offset-right",
      `${offsetPixels}px`
    )
  }, [maxAdditionalSize])

  const childrenWithProps = React.useMemo(() => {
    return React.Children.map(children, (child) =>
      React.isValidElement(child)
        ? React.cloneElement(child, {
            handleIconHover,
            iconSize,
          })
        : child
    )
  }, [children, handleIconHover, iconSize])

  return (
    <nav ref={dockRef} role="navigation" aria-label="Main Dock" className="flex justify-center">
      <ul
        className={cn(
          "flex items-end gap-1 rounded-2xl border border-gray-200/80 bg-white/90 backdrop-blur-xl p-2 shadow-xl shadow-black/5",
          className
        )}
      >
        {childrenWithProps}
      </ul>
    </nav>
  )
}

export { scaleValue }
