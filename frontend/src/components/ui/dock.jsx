import * as React from "react"
import { useRef, useCallback } from "react"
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
  onMouseMove,
  children,
  iconSize = 48,
  isActive,
}) {
  return (
    <li
      style={{
        transition: "width 150ms cubic-bezier(0.25, 1, 0.5, 1), height 150ms cubic-bezier(0.25, 1, 0.5, 1), margin-top 150ms cubic-bezier(0.25, 1, 0.5, 1)",
        "--icon-size": `${iconSize}px`,
        width: `${iconSize}px`,
        height: `${iconSize}px`,
      }}
      onMouseMove={onMouseMove}
      onClick={onClick}
      className={cn(
        "icon group/li flex cursor-pointer items-center justify-center",
        "hover:-mt-[calc(var(--icon-size)/2)] hover:!h-[calc(var(--icon-size)*1.5)] hover:!w-[calc(var(--icon-size)*1.5)]",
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
          isActive && "ring-2 ring-teal-500 ring-offset-1"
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
            isActive ? "text-teal-600" : "text-[#0f0f10]"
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
  maxAdditionalSize = 5,
  iconSize = 48,
}) {
  const dockRef = useRef(null)

  const handleIconHover = useCallback((e) => {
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

  // Clone children with additional props
  const enhancedChildren = React.Children.map(children, (child) => {
    if (React.isValidElement(child)) {
      return React.cloneElement(child, {
        onMouseMove: handleIconHover,
        iconSize,
      })
    }
    return child
  })

  return (
    <>
      <style>
        {`
          .dock-container .icon:hover + .icon {
            width: calc(var(--icon-size) * 1.33 + var(--dock-offset-right, 0px)) !important;
            height: calc(var(--icon-size) * 1.33 + var(--dock-offset-right, 0px)) !important;
            margin-top: calc(var(--icon-size) * -0.33 + var(--dock-offset-right, 0) * -1);
          }

          .dock-container .icon:hover + .icon + .icon {
            width: calc(var(--icon-size) * 1.17 + var(--dock-offset-right, 0px)) !important;
            height: calc(var(--icon-size) * 1.17 + var(--dock-offset-right, 0px)) !important;
            margin-top: calc(var(--icon-size) * -0.17 + var(--dock-offset-right, 0) * -1);
          }

          .dock-container .icon:has(+ .icon:hover) {
            width: calc(var(--icon-size) * 1.33 + var(--dock-offset-left, 0px)) !important;
            height: calc(var(--icon-size) * 1.33 + var(--dock-offset-left, 0px)) !important;
            margin-top: calc(var(--icon-size) * -0.33 + var(--dock-offset-left, 0) * -1);
          }

          .dock-container .icon:has(+ .icon + .icon:hover) {
            width: calc(var(--icon-size) * 1.17 + var(--dock-offset-left, 0px)) !important;
            height: calc(var(--icon-size) * 1.17 + var(--dock-offset-left, 0px)) !important;
            margin-top: calc(var(--icon-size) * -0.17 + var(--dock-offset-left, 0) * -1);
          }
        `}
      </style>
      <nav ref={dockRef} role="navigation" aria-label="Main Dock" className="dock-container">
        <ul
          className={cn(
            "flex items-end gap-1 rounded-2xl p-2",
            "border border-gray-200 bg-gradient-to-t from-neutral-50 to-white",
            "shadow-lg shadow-zinc-900/5",
            className
          )}
        >
          {enhancedChildren}
        </ul>
      </nav>
    </>
  )
}

export default Dock
