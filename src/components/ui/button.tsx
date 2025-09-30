import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-all duration-250 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-95 hover:scale-[1.02]",
  {
    variants: {
      variant: {
        default: "bg-blue-500 text-white hover:bg-blue-600 focus-visible:ring-blue-500 shadow-sm hover:shadow-md transition-all duration-250 ease-in-out transform hover:scale-105",
        primary: "bg-blue-600 text-white hover:bg-blue-700 focus-visible:ring-blue-500 shadow-sm hover:shadow-md",
        destructive:
          "bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500 shadow-sm hover:shadow-md",
        outline:
          "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:text-gray-900 focus-visible:ring-blue-500 shadow-sm hover:shadow-md",
        secondary:
          "bg-gray-100 text-gray-900 hover:bg-gray-200 focus-visible:ring-gray-500 shadow-sm hover:shadow-md",
        ghost: "text-gray-700 hover:bg-gray-100 hover:text-gray-900 focus-visible:ring-gray-500",
        link: "text-blue-600 underline-offset-4 hover:underline focus-visible:ring-blue-500",
        accent: "bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700 focus-visible:ring-blue-500 shadow-sm hover:shadow-md",
        success: "bg-green-600 text-white hover:bg-green-700 focus-visible:ring-green-500 shadow-sm hover:shadow-md",
        warning: "bg-yellow-600 text-white hover:bg-yellow-700 focus-visible:ring-yellow-500 shadow-sm hover:shadow-md",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        md: "h-9 rounded-md px-3 text-sm",
        lg: "h-11 rounded-md px-8 text-base",
        xl: "h-12 rounded-lg px-10 text-lg",
        icon: "h-10 w-10",
        "icon-sm": "h-8 w-8",
        "icon-lg": "h-12 w-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  loading?: boolean
  loadingText?: string
  icon?: React.ReactNode
  iconPosition?: 'left' | 'right'
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ 
    className, 
    variant, 
    size, 
    asChild = false, 
    loading = false,
    loadingText,
    icon,
    iconPosition = 'left',
    children,
    disabled,
    ...props 
  }, ref) => {
    const Comp = asChild ? Slot : "button"
    const isDisabled = disabled || loading
    
    const content = loading ? (
      <>
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        {loadingText || children}
      </>
    ) : (
      <>
        {icon && iconPosition === 'left' && (
          <span className="mr-2 flex-shrink-0">{icon}</span>
        )}
        {children}
        {icon && iconPosition === 'right' && (
          <span className="ml-2 flex-shrink-0">{icon}</span>
        )}
      </>
    )
    
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={isDisabled}
        {...props}
      >
        {content}
      </Comp>
    )
  }
)
Button.displayName = "Button"

// Specialized button components for common use cases
const SaveButton = React.forwardRef<HTMLButtonElement, Omit<ButtonProps, 'variant'> & { saving?: boolean }>(
  ({ saving = false, children = "Simpan", ...props }, ref) => (
    <Button
      ref={ref}
      variant="primary"
      loading={saving}
      loadingText="Menyimpan..."
      {...props}
    >
      {children}
    </Button>
  )
)
SaveButton.displayName = "SaveButton"

const DeleteButton = React.forwardRef<HTMLButtonElement, Omit<ButtonProps, 'variant'> & { deleting?: boolean }>(
  ({ deleting = false, children = "Hapus", ...props }, ref) => (
    <Button
      ref={ref}
      variant="destructive"
      loading={deleting}
      loadingText="Menghapus..."
      {...props}
    >
      {children}
    </Button>
  )
)
DeleteButton.displayName = "DeleteButton"

const SubmitButton = React.forwardRef<HTMLButtonElement, Omit<ButtonProps, 'variant' | 'type'> & { submitting?: boolean }>(
  ({ submitting = false, children = "Submit", ...props }, ref) => (
    <Button
      ref={ref}
      variant="primary"
      type="submit"
      loading={submitting}
      loadingText="Memproses..."
      {...props}
    >
      {children}
    </Button>
  )
)
SubmitButton.displayName = "SubmitButton"

const CancelButton = React.forwardRef<HTMLButtonElement, Omit<ButtonProps, 'variant'>>(
  ({ children = "Batal", ...props }, ref) => (
    <Button
      ref={ref}
      variant="outline"
      {...props}
    >
      {children}
    </Button>
  )
)
CancelButton.displayName = "CancelButton"

export { Button, buttonVariants, SaveButton, DeleteButton, SubmitButton, CancelButton }
