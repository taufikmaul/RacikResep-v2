import * as React from "react"
import { TextArea } from "@radix-ui/themes"

import { cn } from "@/lib/utils"

interface TextareaProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'size'> {
  size?: "1" | "2" | "3"
  variant?: "classic" | "surface" | "soft"
  color?: "gray" | "gold" | "bronze" | "brown" | "yellow" | "amber" | "orange" | "tomato" | "red" | "ruby" | "crimson" | "pink" | "plum" | "purple" | "violet" | "iris" | "indigo" | "blue" | "cyan" | "teal" | "jade" | "green" | "grass" | "lime" | "mint" | "sky"
  resize?: "none" | "vertical" | "horizontal" | "both"
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, size = "2", variant = "surface", color, resize = "vertical", ...props }, ref) => {
    return (
      <TextArea
        size={size}
        variant={variant}
        color={color}
        resize={resize}
        className={cn("w-full", className)}
        placeholder={props.placeholder}
        value={props.value as string}
        defaultValue={props.defaultValue as string}
        onChange={props.onChange}
        onBlur={props.onBlur}
        onFocus={props.onFocus}
        disabled={props.disabled}
        required={props.required}
        name={props.name}
        id={props.id}
        rows={props.rows}
        cols={props.cols}
        ref={ref}
      />
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }
