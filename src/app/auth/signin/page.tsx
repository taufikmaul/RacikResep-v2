'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AnimatedText, AnimatedTextAdvanced } from '@/components/ui/animated-text'
import { ChefHat, Loader2, Eye, EyeOff, Facebook } from 'lucide-react'
import LightRays from '@/blocks/Backgrounds/LightRays/LightRays'

export default function SignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [socialLoading, setSocialLoading] = useState<null | 'google' | 'facebook'>(null)
  const router = useRouter()

  const GoogleIcon = () => (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path fill="#EA4335" d="M12 10.2v3.72h5.29c-.23 1.27-.92 2.35-1.95 3.07l3.15 2.45c1.84-1.7 2.9-4.21 2.9-7.21 0-.68-.06-1.33-.18-1.95H12z" />
      <path fill="#34A853" d="M6.55 13.27l-.82.62-2.52 1.96C4.4 19.52 7.94 22 12 22c2.4 0 4.41-.79 5.88-2.16l-3.15-2.45c-.85.57-1.94.92-2.73.92-2.1 0-3.89-1.42-4.53-3.34z" />
      <path fill="#4A90E2" d="M3.21 7.15A9.96 9.96 0 0 0 2 12c0 1.67.4 3.24 1.09 4.63l3.46-2.7a5.95 5.95 0 0 1-.31-1.93c0-.67.12-1.31.31-1.93z" />
      <path fill="#FBBC05" d="M12 4.75c1.31 0 2.48.45 3.4 1.32l2.55-2.55C16.41 1.92 14.4 1 12 1 7.94 1 4.4 3.48 2.21 7.15l3.64 2.89C6.61 6.17 9.9 4.75 12 4.75z" />
    </svg>
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })

      if (result?.error) {
        setError('Invalid email or password')
      } else {
        router.push('/auth/post-login')
      }
    } catch {
      setError('An error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSocialLogin = async (provider: 'google' | 'facebook') => {
    setError('')
    setSocialLoading(provider)
    try {
      await signIn(provider, { callbackUrl: '/auth/post-login' })
    } catch {
      setError('Tidak dapat terhubung ke penyedia. Silakan coba lagi.')
      setSocialLoading(null)
    }
  }

  return (
    <>
     <div className='absolute w-full h-full left-0 top-0 z-0'>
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
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 z-50">
      <div className="max-w-md w-full space-y-8">
        <div className="text-left flex flex-row justify-center items-center gap-4">
          <div className="animate-fade-in-up flex justify-center mb-6">
            <div className="p-3 rounded-2xl shadow-lg" style={{ background: "var(--accent-9)" }}>
              <ChefHat className="h-8 w-8 text-white" />
            </div>
          </div>
          <div className="mb-4 flex flex-start flex-col text-left">
            <AnimatedTextAdvanced 
              text="RacikResep"
              className="text-2xl font-bold"
              delay={80}
              fadeInDuration={1000}
              blurAmount={5}
            />
            <span className='text-sm'>Kelola resep dan hitung COGS dengan mudah</span>
          </div>
        </div>
        
        <div className="animate-fade-in-up-delay-2">
          <Card className="shadow-xl border-0 backdrop-blur-sm" style={{ background: "var(--color-panel-translucent)" }}>
            <CardHeader className="text-center pb-8">
              <CardTitle className="text-2xl font-bold">Masuk ke Akun Anda</CardTitle>
              <CardDescription className="mt-2">
                Masukkan email dan password untuk mengakses dashboard
              </CardDescription>
            </CardHeader>
            <CardContent className="px-8 pb-8">
              <form onSubmit={handleSubmit} className="space-y-6">
                {error && (
                  <div className="px-4 py-3 rounded-lg text-sm flex items-center" style={{ background: "var(--red-3)", border: "1px solid var(--red-6)", color: "var(--red-11)" }}>
                    <div className="w-2 h-2 rounded-full mr-3" style={{ background: "var(--red-9)" }}></div>
                    {error}
                  </div>
                )}
                
                <div>
                  <label htmlFor="email" className="block text-sm font-semibold mb-2" style={{ color: "var(--gray-12)" }}>
                    Email Address
                  </label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="nama@email.com"
                    className="h-12 px-4 border-2 rounded-lg transition-colors" style={{ borderColor: "var(--gray-7)" }}
                  />
                </div>
                
                <div>
                  <label htmlFor="password" className="block text-sm font-semibold mb-2" style={{ color: "var(--gray-12)" }}>
                    Password
                  </label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="Masukkan password"
                      className="h-12 px-4 pr-12 border-2 rounded-lg transition-colors" style={{ borderColor: "var(--gray-7)" }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 transition-colors" style={{ color: "var(--gray-10)" }}
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full h-12 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200" style={{ background: "var(--accent-9)" }} 
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Memproses...
                    </>
                  ) : (
                    'Masuk ke Dashboard'
                  )}
                </Button>
              </form>

              <div className="mt-6">
                <div className="relative mb-6">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" style={{ borderColor: "var(--gray-6)" }}></span>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-transparent" style={{ color: "var(--gray-10)", background: "var(--color-panel-translucent)" }}>
                      atau lanjutkan dengan
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-12 font-semibold"
                    onClick={() => handleSocialLogin('google')}
                    disabled={socialLoading !== null}
                    icon={<GoogleIcon />}
                  >
                    {socialLoading === 'google' ? 'Menghubungkan...' : 'Masuk dengan Google'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-12 font-semibold"
                    onClick={() => handleSocialLogin('facebook')}
                    disabled={socialLoading !== null}
                    icon={<Facebook className="h-5 w-5" />}
                  >
                    {socialLoading === 'facebook' ? 'Menghubungkan...' : 'Masuk dengan Facebook'}
                  </Button>
                </div>
              </div>
              
              <div className="mt-8 text-center">
                <p style={{ color: "var(--gray-11)" }}>
                  Belum punya akun?{' '}
                  <Link href="/auth/signup" className="font-semibold transition-colors" style={{ color: "var(--accent-11)" }}>
                    Daftar sekarang
                  </Link>
                </p>
                <div className="mt-4 pt-4" style={{ borderTop: "1px solid var(--gray-6)" }}>
                  <Link href="/" className="text-sm transition-colors" style={{ color: "var(--gray-10)" }}>
                    ← Kembali ke beranda
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
    </>
  )
}
