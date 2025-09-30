import { Business } from '@prisma/client'
import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import GoogleProvider from 'next-auth/providers/google'
import FacebookProvider from 'next-auth/providers/facebook'
import bcrypt from 'bcryptjs'
import { randomBytes } from 'crypto'
import { prisma } from './prisma'

const serializeBusiness = (business: Business) => ({
  id: business.id,
  name: business.name,
  currency: business.currency,
  language: business.language,
  theme: business.theme,
  businessType: business.businessType,
  onboardingCompleted: business.onboardingCompleted
})

const credentialsProvider = CredentialsProvider({
  name: 'credentials',
  credentials: {
    email: { label: 'Email', type: 'email' },
    password: { label: 'Password', type: 'password' }
  },
  async authorize(credentials) {
    if (!credentials?.email || !credentials?.password) {
      return null
    }

    const user = await prisma.user.findUnique({
      where: {
        email: credentials.email
      },
      include: {
        business: true
      }
    })

    if (!user) {
      return null
    }

    const isPasswordValid = await bcrypt.compare(
      credentials.password,
      user.password
    )

    if (!isPasswordValid) {
      return null
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      business: user.business ? serializeBusiness(user.business) : undefined
    }
  }
})

const providers: NextAuthOptions['providers'] = [credentialsProvider]

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET
    })
  )
}

if (process.env.FACEBOOK_CLIENT_ID && process.env.FACEBOOK_CLIENT_SECRET) {
  providers.push(
    FacebookProvider({
      clientId: process.env.FACEBOOK_CLIENT_ID,
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET
    })
  )
}

export const authOptions: NextAuthOptions = {
  providers,
  session: {
    strategy: 'jwt'
  },
  callbacks: {
    async signIn({ user, account }) {
      try {
        if (account?.provider === 'credentials') {
          return true
        }

        if (!user.email) {
          return false
        }

        const existingUser = await prisma.user.findUnique({
          where: { email: user.email },
          include: { business: true }
        })

        if (existingUser) {
          user.id = existingUser.id
          user.name = existingUser.name
          user.business = existingUser.business
            ? serializeBusiness(existingUser.business)
            : undefined
          return true
        }

        const fallbackName = user.name ?? user.email.split('@')[0]
        const generatedPassword = randomBytes(32).toString('hex')
        const hashedPassword = await bcrypt.hash(generatedPassword, 12)

        const createdUser = await prisma.user.create({
          data: {
            email: user.email,
            name: fallbackName,
            password: hashedPassword,
            business: {
              create: {
                name: `${fallbackName}'s Business`,
                currency: 'IDR',
                language: 'id',
                theme: 'light',
                businessType: 'general',
                onboardingCompleted: false
              }
            }
          },
          include: {
            business: true
          }
        })

        user.id = createdUser.id
        user.name = createdUser.name
        user.business = createdUser.business
          ? serializeBusiness(createdUser.business)
          : undefined

        return true
      } catch (error) {
        console.error('OAuth sign-in error', error)
        return false
      }
    },
    async jwt({ token, user, trigger }) {
      if (user) {
        token.business = user.business
      } else if (trigger === 'update' && token.sub) {
        const refreshedUser = await prisma.user.findUnique({
          where: { id: token.sub },
          include: { business: true }
        })

        if (refreshedUser?.business) {
          token.business = serializeBusiness(refreshedUser.business)
        } else {
          token.business = undefined
        }
      }
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.sub!
        session.user.business = token.business as {
          id: string
          name: string
          currency: string
          language: string
          theme: string
          businessType: string
          onboardingCompleted: boolean
        } | undefined
      }
      return session
    }
  },
  pages: {
    signIn: '/auth/signin'
  }
}
