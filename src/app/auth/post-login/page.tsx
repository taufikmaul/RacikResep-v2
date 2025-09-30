'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Loader2 } from 'lucide-react'

export default function PostLoginPage() {
  const router = useRouter()
  const { data: session, status } = useSession()

  useEffect(() => {
    if (status === 'loading') {
      return
    }

    if (!session?.user) {
      router.replace('/auth/signin')
      return
    }

    const onboardingCompleted = session.user.business?.onboardingCompleted
    router.replace(onboardingCompleted ? '/dashboard' : '/onboarding')
  }, [status, session, router])

  return (
    <div className="min-h-screen flex flex-col items-center justify-center space-y-4" style={{ background: "var(--color-background)" }}>
      <Loader2 className="h-8 w-8 animate-spin" style={{ color: "var(--accent-9)" }} />
      <p className="text-sm" style={{ color: "var(--gray-11)" }}>
        Mengarahkan Anda ke halaman yang tepat...
      </p>
    </div>
  )
}
