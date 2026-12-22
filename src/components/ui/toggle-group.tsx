import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group"
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { useScrollRow } from "@/hooks/use-scroll-row"
import { cn } from "@/lib/utils"

/** Stays on one line and scrolls when its options do not fit. A vertical group
 * stacks. Use `className="flex-wrap overflow-visible"` where every option must show. */
function ToggleGroup<Value extends string = string>({
  className,
  children,
  ref: outerRef,
  ...props
}: ToggleGroupPrimitive.Props<Value>) {
  const { ref, rowProps, before, after } = useScrollRow<HTMLDivElement>({
    ref: outerRef,
    disabled: props.orientation === "vertical",
  })
  return (
    <ToggleGroupPrimitive
      ref={ref}
      data-slot="toggle-group"
      {...rowProps}
      className={(state) =>
        cn(
          "evenform-toggle-group",
          typeof className === "function" ? className(state) : className
        )
      }
      {...props}
    >
      {before}
      {children}
      {after}
    </ToggleGroupPrimitive>
  )
}

function ToggleGroupItem<Value extends string = string>({
  className,
  ...props
}: TogglePrimitive.Props<Value>) {
  return (
    <TogglePrimitive
      data-slot="toggle-group-item"
      className={(state) =>
        cn(
          "evenform-toggle-item",
          typeof className === "function" ? className(state) : className
        )
      }
      {...props}
    />
  )
}

export { ToggleGroup, ToggleGroupItem }
