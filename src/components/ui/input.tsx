import * as React from "react"
import { AspectRatio, TextField } from "@radix-ui/themes"
import { Upload, File, X, DollarSign, Euro, PoundSterling, JapaneseYen } from "lucide-react"

import { cn } from "@/lib/utils"

interface FileDropAreaProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  dropArea?: boolean
  dropAreaText?: string
  acceptedFileTypes?: string
  maxFileSize?: number
  multiple?: boolean
  onFileSelect?: (files: FileList | null) => void
  showPreview?: boolean
  onFileRemove?: () => void
  existingImageUrl?: string
}

const FileDropArea = React.forwardRef<HTMLInputElement, FileDropAreaProps>(
  ({ className, dropArea = false, dropAreaText = "Drag & drop file here or click to browse", acceptedFileTypes, maxFileSize, onFileSelect, multiple = false, showPreview = false, onFileRemove, existingImageUrl, ...props }, ref) => {
    const [isDragOver, setIsDragOver] = React.useState(false)
    const [selectedFiles, setSelectedFiles] = React.useState<FileList | null>(null)
    const [error, setError] = React.useState<string>("")
    const [previewUrls, setPreviewUrls] = React.useState<string[]>([])

    const validateFile = (file: File): string | null => {
      if (maxFileSize && file.size > maxFileSize) {
        return `File size exceeds ${(maxFileSize / 1024 / 1024).toFixed(1)}MB limit`
      }
      
      if (acceptedFileTypes) {
        const acceptedTypes = acceptedFileTypes.split(',').map(type => type.trim())
        const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase()
        const mimeType = file.type
        
        const isValidType = acceptedTypes.some(type => {
          // Handle wildcard MIME types like "image/*"
          if (type.includes('/*')) {
            const baseType = type.split('/')[0]
            return mimeType.startsWith(baseType + '/')
          }
          // Handle exact MIME type match
          if (type === mimeType) {
            return true
          }
          // Handle file extension match
          if (type.startsWith('.') && fileExtension === type) {
            return true
          }
          // Handle extension without dot
          if (!type.startsWith('.') && !type.includes('/') && fileExtension === '.' + type) {
            return true
          }
          return false
        })
        
        if (!isValidType) {
          return `File type not accepted. Accepted types: ${acceptedFileTypes}`
        }
      }
      
      return null
    }

    const createPreviewUrls = (files: FileList) => {
      const urls: string[] = []
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        if (file.type.startsWith('image/')) {
          urls.push(URL.createObjectURL(file))
        }
      }
      return urls
    }

    const handleFileChange = (files: FileList | null) => {
      setError("")
      
      if (files && files.length > 0) {
        // Validate all files
        for (let i = 0; i < files.length; i++) {
          const validationError = validateFile(files[i])
          if (validationError) {
            setError(validationError)
            return
          }
        }
        
        // Create preview URLs if showPreview is enabled
        if (showPreview) {
          // Clean up previous URLs
          previewUrls.forEach(url => URL.revokeObjectURL(url))
          const newUrls = createPreviewUrls(files)
          setPreviewUrls(newUrls)
        }
      } else {
        // Clean up preview URLs when no files
        if (showPreview) {
          previewUrls.forEach(url => URL.revokeObjectURL(url))
          setPreviewUrls([])
        }
      }
      
      setSelectedFiles(files)
      onFileSelect?.(files)
    }

    const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragOver(true)
    }

    const handleDragLeave = (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragOver(false)
    }

    const handleDrop = (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragOver(false)
      handleFileChange(e.dataTransfer.files)
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      handleFileChange(e.target.files)
      props.onChange?.(e)
    }

    const removeFile = (index?: number) => {
      if (multiple && index !== undefined && selectedFiles) {
        // Remove specific file from multiple selection
        const filesArray = Array.from(selectedFiles)
        filesArray.splice(index, 1)
        
        // Clean up preview URL for removed file
        if (showPreview && previewUrls[index]) {
          URL.revokeObjectURL(previewUrls[index])
          const newUrls = [...previewUrls]
          newUrls.splice(index, 1)
          setPreviewUrls(newUrls)
        }
        
        // Create new FileList
        const dt = new DataTransfer()
        filesArray.forEach(file => dt.items.add(file))
        const newFileList = dt.files
        
        setSelectedFiles(newFileList.length > 0 ? newFileList : null)
        onFileSelect?.(newFileList.length > 0 ? newFileList : null)
        
        if (ref && 'current' in ref && ref.current) {
          ref.current.files = newFileList
        }
      } else {
        // Remove all files
        if (showPreview) {
          previewUrls.forEach(url => URL.revokeObjectURL(url))
          setPreviewUrls([])
        }
        
        setSelectedFiles(null)
        setError("")
        onFileSelect?.(null)
        onFileRemove?.()
        if (ref && 'current' in ref && ref.current) {
          ref.current.value = ""
        }
      }
    }

    // Cleanup effect for preview URLs
    React.useEffect(() => {
      return () => {
        previewUrls.forEach(url => URL.revokeObjectURL(url))
      }
    }, [])

    // Regular file input (non-drop area)
    if (!dropArea) {
      return (
        <input
          type="file"
          className={cn(
            "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
          ref={ref}
          accept={acceptedFileTypes}
          onChange={handleInputChange}
          {...props}
        />
      )
    }

    // Drop area file input
    return (
      <div className="space-y-2">
        {/* Show drop area only if no files selected or multiple files allowed */}
        {(!selectedFiles || selectedFiles.length === 0 || multiple) && (
          <div
            className={cn(
              "relative border-2 border-dashed rounded-lg text-center transition-colors cursor-pointer",
              selectedFiles && selectedFiles.length > 0 ? "p-3" : "p-6",
              isDragOver ? "border-blue-400 bg-blue-50" : "border-gray-300 hover:border-gray-400",
              error ? "border-red-400 bg-red-50" : "",
              props.disabled ? "opacity-50 cursor-not-allowed" : "",
              className
            )}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => !props.disabled && ref && 'current' in ref && ref.current?.click()}
          >
            <input
              {...props}
              ref={ref}
              type="file"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={handleInputChange}
              disabled={props.disabled}
            />
            
            <div className={cn("space-y-2", selectedFiles && selectedFiles.length > 0 && multiple ? "space-y-1" : "")}>
              <Upload className={cn("mx-auto text-gray-400", selectedFiles && selectedFiles.length > 0 && multiple ? "h-5 w-5" : "h-8 w-8")} />
              <div className={cn("text-gray-600", selectedFiles && selectedFiles.length > 0 && multiple ? "text-xs" : "text-sm")}>
                {multiple && selectedFiles && selectedFiles.length > 0 ? "Add more files" : dropAreaText}
              </div>
              
              {!multiple && acceptedFileTypes && (
                <p className="text-xs text-gray-500">
                  Accepted: {acceptedFileTypes}
                </p>
              )}
              
              {!multiple && maxFileSize && !error && (
                <p className="text-xs text-gray-500">
                  Max size: {(maxFileSize / 1024 / 1024).toFixed(1)}MB
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-4">
          
        </div>
        
        {selectedFiles && selectedFiles.length > 0 && (
          <div className="space-y-2">
            {multiple ? (
              // Multiple files display
              <div className="space-y-1">
                {Array.from(selectedFiles).map((file, index) => (
                  <div key={index} className="p-2 bg-gray-50 rounded border text-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 min-w-0 flex-1">
                        <File className="w-3 h-3 text-gray-500 flex-shrink-0" />
                        <span className="text-gray-700 truncate">{file.name}</span>
                        <span className="text-xs text-gray-500 flex-shrink-0">
                          ({(file.size / 1024).toFixed(1)} KB)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="text-gray-400 hover:text-red-500 transition-colors ml-2 flex-shrink-0"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              // Single file display - compact
              <div className="p-2 bg-gray-50 rounded border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 min-w-0 flex-1">
                    <File className="w-4 h-4 text-gray-500 flex-shrink-0" />
                    <span className="text-sm text-gray-700 truncate">{selectedFiles[0].name}</span>
                    <span className="text-xs text-gray-500 flex-shrink-0">
                      ({(selectedFiles[0].size / 1024).toFixed(1)} KB)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile()}
                    className="text-gray-400 hover:text-red-500 transition-colors ml-2 flex-shrink-0"
                    title="Remove file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {showPreview && (previewUrls.length > 0 || existingImageUrl) && (
          <div className="mt-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {/* Show existing image if no new files are selected */}
              {existingImageUrl && previewUrls.length === 0 && (
                <AspectRatio ratio={1 / 1} className="relative group">
                  <img
                    src={existingImageUrl}
                    alt="Current image"
                    style={{
                      objectFit: "cover",
                      width: "100%",
                      height: "100%",
                      borderRadius: "var(--radius-2)",
                    }}
                    className="rounded border bg-gray-50"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onFileRemove?.()
                    }}
                    className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Remove image"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </AspectRatio>
              )}
              {/* Show new file previews */}
              {previewUrls.map((url, index) => (
                <AspectRatio key={index} className="relative group">
                  <img
                    src={url}
                    alt={`Preview ${index + 1}`}
                    style={{
                      objectFit: "cover",
                      width: "100%",
                      height: "100%",
                      borderRadius: "var(--radius-2)",
                    }}
                    className="border bg-gray-50"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Remove image"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </AspectRatio>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }
)
FileDropArea.displayName = "FileDropArea"

interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: "1" | "2" | "3"
  variant?: "classic" | "surface" | "soft"
  color?: "gray" | "gold" | "bronze" | "brown" | "yellow" | "amber" | "orange" | "tomato" | "red" | "ruby" | "crimson" | "pink" | "plum" | "purple" | "violet" | "iris" | "indigo" | "blue" | "cyan" | "teal" | "jade" | "green" | "grass" | "lime" | "mint" | "sky"
  radius?: "none" | "small" | "medium" | "large" | "full"
  // Legacy currency support (kept for backward compatibility)
  currency?: boolean
  currencySymbol?: string
  // New flexible icon system
  startIcon?: React.ReactNode | 'currency' | 'dollar' | 'euro' | 'pound' | 'yen'
  endIcon?: React.ReactNode
  startText?: string
  endText?: string
  // File input props
  dropArea?: boolean
  dropAreaText?: string
  acceptedFileTypes?: string
  maxFileSize?: number
  onFileSelect?: (files: FileList | null) => void
  showPreview?: boolean
  onFileRemove?: () => void
  existingImageUrl?: string
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", size = "3", variant = "classic", color, radius = "medium", currency = false, currencySymbol = "Rp", startIcon, endIcon, startText, endText, dropArea = false, dropAreaText = "Drag & drop file here or click to browse", acceptedFileTypes, maxFileSize, onFileSelect, showPreview = false, onFileRemove, existingImageUrl, ...props }, ref) => {
    // File input with optional drop area
    if (type === "file") {
      return <FileDropArea 
        className={className}
        dropArea={dropArea}
        dropAreaText={dropAreaText}
        acceptedFileTypes={acceptedFileTypes}
        maxFileSize={maxFileSize}
        onFileSelect={onFileSelect}
        showPreview={showPreview}
        onFileRemove={onFileRemove}
        existingImageUrl={existingImageUrl}
        ref={ref}
        {...props}
      />
    }

    // For other special input types that TextField doesn't support, use native input
    if (type === "color" || type === "checkbox" || type === "radio" || type === "button" || type === "image" || type === "range" || type === "reset" || type === "submit") {
      return (
        <input
          type={type}
          className={cn(
            "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
          ref={ref}
          {...props}
        />
      )
    }

    // Helper function to render icon based on type
    const renderIcon = (iconProp: React.ReactNode | string) => {
      if (typeof iconProp === 'string') {
        switch (iconProp) {
          case 'currency':
          case 'dollar':
            return <DollarSign className="h-4 w-4 text-gray-500" />
          case 'euro':
            return <Euro className="h-4 w-4 text-gray-500" />
          case 'pound':
            return <PoundSterling className="h-4 w-4 text-gray-500" />
          case 'yen':
            return <JapaneseYen className="h-4 w-4 text-gray-500" />
          default:
            return <span className="text-gray-500 text-sm">{iconProp}</span>
        }
      }
      return iconProp
    }

    // Determine what to show in start slot (priority: startIcon > currency > startText)
    const getStartSlotContent = () => {
      if (startIcon) {
        return renderIcon(startIcon)
      }
      if (currency) {
        return <span className="text-gray-500 text-sm">{currencySymbol}</span>
      }
      if (startText) {
        return <span className="text-gray-500 text-sm">{startText}</span>
      }
      return null
    }

    // Determine what to show in end slot
    const getEndSlotContent = () => {
      if (endIcon) {
        return renderIcon(endIcon)
      }
      if (endText) {
        return <span className="text-gray-500 text-sm">{endText}</span>
      }
      return null
    }

    const startSlotContent = getStartSlotContent()
    const endSlotContent = getEndSlotContent()

    // Enhanced input with flexible icon/text support
    return (
      <TextField.Root
        type={type as "number" | "hidden" | "date" | "datetime-local" | "email" | "month" | "password" | "search" | "tel" | "text" | "time" | "url" | "week"}
        size={size}
        variant={variant}
        color={color}
        radius={radius}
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
        step={props.step}
        min={props.min}
        max={props.max}
        ref={ref}
        className={cn("w-full", className)}
      >
        {startSlotContent && (
          <TextField.Slot>
            {startSlotContent}
          </TextField.Slot>
        )}
        {endSlotContent && (
          <TextField.Slot side="right">
            {endSlotContent}
          </TextField.Slot>
        )}
      </TextField.Root>
    )
  }
)
Input.displayName = "Input"

export { Input }
