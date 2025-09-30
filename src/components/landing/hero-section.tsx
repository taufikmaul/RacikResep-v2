"use client"

import { useState, useEffect } from 'react'
import { AnimatedText } from '@/components/ui/animated-text'
import BlurText from '@/blocks/TextAnimations/BlurText/BlurText'
import LightRays from '@/blocks/Backgrounds/LightRays/LightRays'

export function HeroSection() {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [isHovering, setIsHovering] = useState(false)

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY })
    }

    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [])

  // Debug: Log when component mounts
  useEffect(() => {
    console.log('Hero section mounted, animations should be working')
  }, [])

  return (
    <section 
      className="relative min-h-screen flex items-center justify-center overflow-hidden"
    >

      <div className='absolute w-full h-full left-0 top-0'>
       <LightRays
          raysOrigin="top-center"
          raysColor="#00ffff"
          raysSpeed={1.5}
          lightSpread={0.8}
          rayLength={1.2}
          followMouse={false}
          mouseInfluence={0.1}
          noiseAmount={0.1}
          distortion={0.1}
          className="custom-rays"
        />
      </div>

      {/* Main Content */}
      <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
        <div className="space-y-8">
          {/* Main Animated Headline */}
          <div className="interactive-glow">
            <BlurText
            text="Kelola Resep & Bisnis Lebih Cerdas"
              delay={150}
              animateBy="words"
              direction="top"
              className="text-4xl text-center md:text-6xl lg:text-7xl font-bold text-gray-700 flex justify-center items-center"
            />
          </div>
          
          
          {/* Subtitle with delayed animation */}
          <div className="max-w-2xl mx-auto">
            <span className='text-xl text-center text-gray-800'>Platform lengkap untuk mengelola resep, menghitung biaya produksi, dan mengoptimalkan keuntungan bisnis kuliner Anda</span>
          </div>
          
          {/* CTA Buttons with staggered animation */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-8">
            <button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-4 rounded-lg font-semibold text-lg transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105 animate-bounce-gentle">
              Mulai Gratis
            </button>
            <button className="border-2 border-gray-300 hover:border-gray-400 text-gray-700 px-8 py-4 rounded-lg font-semibold text-lg transition-all duration-300 hover:bg-white hover:shadow-lg hover:scale-105">
              Lihat Demo
            </button>
          </div>
        </div>
      </div>

      {/* Shimmer Effect Overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer pointer-events-none"></div>
    </section>
  )
}
