"use client"

import React from 'react'
import { Check, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

interface Step {
  id: string
  title: string
  description?: string
  isCompleted?: boolean
  isActive?: boolean
}

interface StepWizardProps {
  steps: Step[]
  currentStep: number
  onStepChange: (step: number) => void
  onNext?: () => void
  onPrevious?: () => void
  onComplete?: () => void
  nextLabel?: string
  previousLabel?: string
  completeLabel?: string
  isNextDisabled?: boolean
  isPreviousDisabled?: boolean
  isCompleteDisabled?: boolean
  cancelAction?: () => void
  cancelLabel?: string
  children: React.ReactNode
}

export function StepWizard({
  steps,
  currentStep,
  onStepChange,
  onNext,
  onPrevious,
  onComplete,
  nextLabel = "Selanjutnya",
  previousLabel = "Sebelumnya", 
  completeLabel = "Selesai",
  isNextDisabled = false,
  isPreviousDisabled = false,
  isCompleteDisabled = false,
  cancelAction,
  cancelLabel = "Batal",
  children
}: StepWizardProps) {
  const isLastStep = currentStep === steps.length - 1
  const isFirstStep = currentStep === 0

  // Responsive: horizontal scroll for steps on mobile, progress bar, sticky/fixed nav on mobile
  const progressPercent = Math.round(((currentStep + 1) / steps.length) * 100)
  // Refs for step buttons
  const stepRefs = React.useRef<(HTMLButtonElement | null)[]>([])
  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null)
  const [showStartFade, setShowStartFade] = React.useState(false)
  const [showEndFade, setShowEndFade] = React.useState(false)

  const updateFadeState = React.useCallback(() => {
    const container = scrollContainerRef.current
    if (!container) return

    const { scrollLeft, scrollWidth, clientWidth } = container
    const maxScrollLeft = Math.max(0, scrollWidth - clientWidth)

    if (maxScrollLeft <= 0) {
      setShowStartFade(false)
      setShowEndFade(false)
      return
    }

    setShowStartFade(scrollLeft > 8)
    setShowEndFade(scrollLeft < maxScrollLeft - 8)
  }, [])

  // Scroll active step into view when currentStep changes
  React.useEffect(() => {
    const activeBtn = stepRefs.current[currentStep]
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    }
    const id = window.requestAnimationFrame(updateFadeState)
    return () => window.cancelAnimationFrame(id)
  }, [currentStep, updateFadeState])

  React.useEffect(() => {
    const container = scrollContainerRef.current
    if (!container) return

    updateFadeState()

    const handleScroll = () => updateFadeState()

    container.addEventListener('scroll', handleScroll)
    window.addEventListener('resize', handleScroll)

    return () => {
      container.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
  }, [steps.length, updateFadeState])

  return (
    <div className="w-full">
      {/* Pulse animation for indicator-progress */}
      <style>{`
        @keyframes indicatorPulse {
          0% { box-shadow: 0 0 0 0 rgba(37, 99, 235, 0.5); }
          70% { box-shadow: 0 0 0 8px rgba(37, 99, 235, 0); }
          100% { box-shadow: 0 0 0 0 rgba(37, 99, 235, 0); }
        }
        .indicator-progress {
          animation: indicatorPulse 1.2s infinite;
        }
      `}</style>
      {/* Step Indicator - max 3 visible, scrollable if more */}
      <div className="mb-6">
        <div
          className="relative"
          style={{
            '--step-wizard-bg': 'var(--color-panel-solid, var(--background, #ffffff))',
            backgroundColor: 'var(--color-panel-solid, var(--background, #ffffff))',
          } as React.CSSProperties}
        >
          <nav
            aria-label="Progress"
            ref={scrollContainerRef}
            onScroll={updateFadeState}
            className='overflow-x-auto bg-transparent'
          >
            <ol
              className="flex items-center gap-0 overflow-x-hidden md:scrollbar-none px-1 md:px-0 w-full"
              style={{
                WebkitOverflowScrolling: 'touch',
              }}
            >
              {steps.map((step, index) => {
                const isActive = index === currentStep
                const isCompleted = index < currentStep || step.isCompleted
                const isClickable = index <= currentStep
                return (
                  <li
                    key={step.id}
                    className="flex items-center justify-center flex-shrink-0 md:min-w-0"
                    style={{ display: 'flex' }}
                  >
                    <div className="flex w-full flex-col md:flex-row items-center gap-2 md:gap-0">
                      <button
                        ref={el => {
                          stepRefs.current[index] = el
                          // Do not return anything from the ref callback
                        }}
                        onClick={() => isClickable && onStepChange(index)}
                        disabled={!isClickable}
                        aria-current={isActive ? 'step' : undefined}
                        className={cn(
                          "flex items-center justify-center w-10 h-10 aspect-square rounded-full border-2 text-base font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-blue-200",
                          isActive && "border-blue-600 bg-blue-600 text-white",
                          isCompleted && !isActive && "border-green-600 bg-green-600 text-white",
                          !isActive && !isCompleted && "border-gray-300 bg-white text-gray-500",
                          isClickable && !isActive && "hover:border-gray-400 cursor-pointer",
                          !isClickable && "cursor-not-allowed"
                        )}
                      >
                        {isCompleted && !isActive ? (
                          <Check className="w-5 h-5" />
                        ) : (
                          <span>{index + 1}</span>
                        )}
                      </button>
                      <div className="md:ml-3 min-w-30 text-center md:text-left">
                        <p className={cn(
                          "text-sm font-semibold md:truncate md:text-left text-center md:max-w-[110px] w-full",
                          isActive && "text-blue-600",
                          isCompleted && !isActive && "text-green-600",
                          !isActive && !isCompleted && "text-gray-500"
                        )}>
                          {step.title}
                        </p>
                        {step.description && (
                          <p className="text-xs text-gray-500 hidden md:block">{step.description}</p>
                        )}
                      </div>
                    </div>
                    {index < steps.length - 1 && (
                      <div className='flex items-center'>
                        <ChevronRight className="w-5 h-full text-gray-300 mx-2 flex-shrink-0" />
                      </div>
                    )}
                  </li>
                )
              })}
            </ol>
          </nav>
          <div
            className={cn(
              'pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[var(--step-wizard-bg)] to-transparent transition-opacity duration-200',
              showStartFade ? 'opacity-100' : 'opacity-0'
            )}
          />
          <div
            className={cn(
              'pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[var(--step-wizard-bg)] to-transparent transition-opacity duration-200',
              showEndFade ? 'opacity-100' : 'opacity-0'
            )}
          />
        </div>
        {/* Progress bar for mobile */}
        <div className="block mt-6 w-full h-1 bg-gray-200 rounded-full">
          <div
            className="h-1 bg-blue-500 rounded-full transition-all relative overflow-visible"
            style={{ width: `${progressPercent}%` }}
          ><div className='indicator-progress bg-blue-500 w-4 h-4 block absolute right-0 transform -translate-y-1/2 top-1/2 rounded-full z-30 '><span className='text-xs text-center flex justify-center absolute top-5 -left-0.5'>{progressPercent}%</span></div></div>
        </div>
      </div>

      {/* Step Content */}
      <div className="mb-8">
        {children}
      </div>

      {/* Navigation Buttons - sticky/fixed on mobile */}
      <div
        className="flex flex-col-reverse gap-3 md:flex-row md:justify-between md:items-center absolute bottom-0 left-0 right-0 z-20 p-4 md:p-5 border-t border-gray-200 bg-white/95 md:bg-[var(--color-panel-solid)] backdrop-blur-md"
        style={{ WebkitBackdropFilter: 'blur(8px)' }}
      >
        <div className="flex gap-2 w-full md:w-auto">
          {cancelAction && (
            <Button
              type="button"
              variant="outline"
              onClick={cancelAction}
              className="w-full md:w-auto"
            >
              {cancelLabel}
            </Button>
          )}
          {!isFirstStep && (
            <Button
              type="button"
              variant="outline"
              onClick={onPrevious}
              disabled={isPreviousDisabled}
              className="w-full md:w-auto"
            >
              {previousLabel}
            </Button>
          )}
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          {!isLastStep && (
            <Button
              type="button"
              onClick={onNext}
              disabled={isNextDisabled}
              className="w-full md:w-auto"
            >
              {nextLabel}
            </Button>
          )}
          {isLastStep && (
            <Button
              type="submit"
              onClick={onComplete}
              disabled={isCompleteDisabled}
              className="w-full md:w-auto"
            >
              {completeLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

export type { Step, StepWizardProps }
