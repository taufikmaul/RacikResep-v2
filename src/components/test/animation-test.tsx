"use client"

import { AnimatedText } from '@/components/ui/animated-text'

export function AnimationTest() {
  return (
    <div className="p-8 space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-4">Animation Test</h2>
        
        {/* Test main hero text */}
        <div className="mb-8">
          <AnimatedText 
            text="Kelola Resep & Bisnis Lebih Cerdas"
            className="text-4xl font-bold text-gray-900"
            delay={60}
            duration={800}
          />
        </div>

        {/* Test subtitle */}
        <div className="mb-8">
          <AnimatedText 
            text="Platform lengkap untuk mengelola resep, kalkulasi biaya, dan analisis bisnis kuliner"
            className="text-xl text-gray-600"
            delay={35}
            duration={600}
          />
        </div>

        {/* Test brand name */}
        <div className="mb-8">
          <AnimatedText 
            text="RacikResep"
            className="text-3xl font-bold text-blue-600"
            delay={80}
            duration={800}
          />
        </div>
      </div>
    </div>
  )
}
