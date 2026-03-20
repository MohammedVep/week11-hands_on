import 'dotenv/config'
import { Prisma, PrismaClient } from '../prisma/generated/client'
import { PrismaPg } from '@prisma/adapter-pg'
import express, { Request, Response, NextFunction } from 'express'
import { createSchema, createYoga } from 'graphql-yoga'
import { GraphQLError } from 'graphql'
import { readFileSync } from 'fs'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import rateLimit from 'express-rate-limit'

const typeDefs = readFileSync('./src/schema.graphql', 'utf-8')

function audit(message: string) {
  console.log(`[AUDIT] ${new Date().toISOString()} ${message}`)
}

const pool = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter: pool })

// Extend Express Request to carry a normalised user object for route handlers
declare global {
  namespace Express {
    interface Request {
      user?: { userId: number; email: string; username: string; role: string }
    }
  }
}

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required')
}

// --- Password validation -------------------------------------------------------

function validatePassword(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters.'
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter.'
  if (!/[a-z]/.test(password)) return 'Password must contain at least one lowercase letter.'
  if (!/[0-9]/.test(password)) return 'Password must contain at least one number.'
  return null
}

// --- JWT helpers ---------------------------------------------------------------

function signToken(payload: { userId: number; email: string; username: string; role: string }): string {
  return jwt.sign(payload, process.env.JWT_SECRET!, { expiresIn: '7d' })
}

function verifyToken(token: string): { userId: number; email: string; username: string; role: string } | null {
  try {
    return jwt.verify(token, process.env.JWT_SECRET!) as { userId: number; email: string; username: string; role: string }
  } catch {
    return null
  }
}

const app = express()

app.use(express.json())

app.use((req: Request, _res: Response, next: NextFunction) => {
  console.log(`→ ${req.method} ${req.path}`)
  next()
})

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: { error: 'Too many attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
})

// --- Auth middleware -----------------------------------------------------------

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' })
    return
  }
  const payload = verifyToken(authHeader.slice(7))
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired token.' })
    return
  }
  req.user = payload
  next()
}

function authorizeRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Forbidden: insufficient permissions.' })
      return
    }
    next()
  }
}

// --- Auth routes --------------------------------------------------------------

app.post('/auth/register', authLimiter, async (req, res) => {
  try {
    const { email, username, firstName, lastName, password, phoneNumber, age } = req.body

    if (!email || !username || !firstName || !lastName || !password) {
      res.status(400).json({ error: 'Missing required fields: email, username, firstName, lastName, password' })
      return
    }

    const pwError = validatePassword(password)
    if (pwError) { res.status(400).json({ error: pwError }); return }

    const hashedPassword = await bcrypt.hash(password, 10)

    const user = await prisma.user.create({
      data: { email, username, firstName, lastName, password: hashedPassword, phoneNumber, age },
    })

    audit(`User registered: ${user.email} (id=${user.id})`)
    const { password: _pw, ...userWithoutPassword } = user
    res.status(201).json(userWithoutPassword)
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(409).json({ error: 'A user with this email already exists.' })
      return
    }
    console.error('Registration error:', error)
    res.status(500).json({ error: 'Registration failed. Please try again later.' })
  }
})

app.post('/auth/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' })
      return
    }

    const user = await prisma.user.findUnique({ where: { email } })

    if (!user || !(await bcrypt.compare(password, user.password))) {
      audit(`Failed login attempt for email: ${email}`)
      res.status(401).json({ error: 'Invalid email or password.' })
      return
    }

    const token = signToken({ userId: user.id, email: user.email, username: user.username, role: user.role })

    audit(`User logged in: ${user.email} (id=${user.id})`)
    const { password: _pw, ...userWithoutPassword } = user
    res.json({ token, user: userWithoutPassword })
  } catch (error: any) {
    console.error('Login error:', error)
    res.status(500).json({ error: 'Login failed. Please try again later.' })
  }
})

app.post('/auth/logout', requireAuth, (req, res) => {
  audit(`User logged out: ${req.user!.email} (id=${req.user!.userId})`)
  res.status(204).send()
})

app.get('/auth/me', requireAuth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } })
    if (!user) {
      res.status(404).json({ error: 'User not found.' })
      return
    }
    const { password: _pw, ...userWithoutPassword } = user
    res.json(userWithoutPassword)
  } catch (error: any) {
    console.error('Auth me error:', error)
    res.status(500).json({ error: 'Failed to retrieve user. Please try again later.' })
  }
})

app.patch('/auth/change-password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body

    if (!newPassword) {
      res.status(400).json({ error: 'New password is required.' })
      return
    }

    const pwError = validatePassword(newPassword)
    if (pwError) { res.status(400).json({ error: pwError }); return }

    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } })
    if (!user) {
      res.status(404).json({ error: 'User not found.' })
      return
    }

    // Voluntary change: current password must be provided and verified
    if (!user.mustChangePassword) {
      if (!currentPassword) {
        res.status(400).json({ error: 'Current password is required.' })
        return
      }
      const valid = await bcrypt.compare(currentPassword, user.password)
      if (!valid) {
        res.status(401).json({ error: 'Current password is incorrect.' })
        return
      }
    }

    if (await bcrypt.compare(newPassword, user.password)) {
      res.status(400).json({ error: 'New password must be different from the current password.' })
      return
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10)

    await prisma.user.update({
      where: { id: req.user!.userId },
      data: { password: hashedPassword, mustChangePassword: false },
    })

    audit(`Password changed for user: ${user.email} (id=${user.id})`)
    res.status(204).send()
  } catch (error: any) {
    console.error('Change password error:', error)
    res.status(500).json({ error: 'Failed to change password.' })
  }
})

// REST =============
// Users
app.get('/', (_req, res) => {
  res.send('Nothing to see here. Check "index.ts" for available endpoints.')
})

app.get('/users', requireAuth, async (_req, res) => {
  const users = await prisma.user.findMany()
  res.json(users.map(({ password: _pw, ...u }) => u))
})

app.post('/users', requireAuth, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { email, username, firstName, lastName, phoneNumber, age, password } = req.body

    if (!email || !username || !firstName || !lastName || !password) {
      res.status(400).json({
        error: 'Missing required fields: email, username, firstName, lastName, password',
      })
      return
    }

    const pwError = validatePassword(password)
    if (pwError) { res.status(400).json({ error: pwError }); return }

    const hashedPassword = await bcrypt.hash(password, 10)

    const user = await prisma.user.create({
      data: { email, username, firstName, lastName, phoneNumber, age, password: hashedPassword, mustChangePassword: true },
    })

    audit(`Admin (id=${req.user!.userId}) created user: ${user.email} (id=${user.id})`)
    const { password: _pw, ...userWithoutPassword } = user
    res.status(201).json(userWithoutPassword)
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(409).json({ error: 'A user with this email already exists.' })
      return
    }
    res.status(500).json({ error: 'Failed to create user.' })
  }
})

app.get('/users/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params

    const user = await prisma.user.findUnique({
      where: { id: Number(id) },
    })

    if (!user) {
      res.status(404).json({ error: `User with id ${id} not found.` })
      return
    }

    const { password: _pw, ...userWithoutPassword } = user
    res.json(userWithoutPassword)
  } catch (error: any) {
    console.error('Fetch user error:', error)
    res.status(500).json({ error: 'Failed to fetch user.' })
  }
})

app.patch('/users/:id', requireAuth, async (req, res) => {
  if (req.user!.role !== 'ADMIN' && req.user!.userId !== Number(req.params.id)) {
    res.status(403).json({ error: 'Forbidden: you can only edit your own profile.' })
    return
  }
  try {
    const { id } = req.params
    const { email, username, firstName, lastName, phoneNumber, age } = req.body

    const user = await prisma.user.update({
      where: { id: Number(id) },
      data: { email, username, firstName, lastName, phoneNumber, age },
    })

    audit(`User (id=${req.user!.userId}) updated profile of user id=${id}`)
    const { password: _pw, ...userWithoutPassword } = user
    res.json(userWithoutPassword)
  } catch (error: any) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'User not found.' })
      return
    }
    if (error.code === 'P2002') {
      res.status(409).json({ error: 'A user with this email already exists.' })
      return
    }
    console.error('Update user error:', error)
    res.status(500).json({ error: 'Failed to update user.' })
  }
})

app.patch('/users/:id/password', requireAuth, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { id } = req.params
    const { newPassword } = req.body

    if (!newPassword) {
      res.status(400).json({ error: 'New password is required.' })
      return
    }

    const pwError = validatePassword(newPassword)
    if (pwError) { res.status(400).json({ error: pwError }); return }

    const user = await prisma.user.findUnique({ where: { id: Number(id) } })
    if (!user) {
      res.status(404).json({ error: 'User not found.' })
      return
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10)
    await prisma.user.update({
      where: { id: Number(id) },
      data: { password: hashedPassword, mustChangePassword: true },
    })

    audit(`Admin (id=${req.user!.userId}) reset password for user: ${user.email} (id=${user.id})`)
    res.status(204).send()
  } catch (error: any) {
    console.error('Admin reset password error:', error)
    res.status(500).json({ error: 'Failed to reset password.' })
  }
})

app.delete('/users/:id', requireAuth, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { id } = req.params

    await prisma.user.delete({
      where: { id: Number(id) },
    })

    audit(`Admin (id=${req.user!.userId}) deleted user id=${id}`)
    res.status(204).send()
  } catch (error: any) {
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'User not found.' })
      return
    }
    if (error.code === 'P2003') {
      res.status(409).json({ error: 'User cannot be deleted: they have associated records.' })
      return
    }
    res.status(500).json({ error: 'Failed to delete user.' })
  }
})

app.get('/users/:id/reviews', requireAuth, async (req, res) => {
  const { id } = req.params

  const reviews = await prisma.review.findMany({
    where: { authorId: Number(id) },
  })

  res.json(reviews)
})

// Reviews
app.get('/reviews', requireAuth, async (req, res) => {
  const { searchString, skip, take, orderBy } = req.query

  const or: Prisma.ReviewWhereInput = searchString
    ? {
      OR: [
        { reviewText: { contains: searchString as string, mode: 'insensitive' } },
      ],
    }
    : {}

  const safeTake = Math.min(Number(take) || 20, 100)

  const reviews = await prisma.review.findMany({
    where: {
      published: true,
      ...or,
    },
    include: { author: true },
    take: safeTake,
    skip: Number(skip) || undefined,
    orderBy: {
      reviewTime: orderBy as Prisma.SortOrder,
    },
  })

  res.json(reviews)
})

app.get('/reviews/:id', requireAuth, async (req, res) => {
  const { id }: { id?: string } = req.params

  const post = await prisma.review.findUnique({
    where: { id: Number(id) },
  })
  res.json(post)
})

app.delete('/reviews/:id', requireAuth, async (req, res) => {
  const reviewId = Number(req.params.id)

  try {
    const review = await prisma.review.findUnique({ where: { id: reviewId } })
    if (!review) {
      res.status(404).json({ error: 'Review not found.' })
      return
    }

    if (req.user!.role !== 'ADMIN' && req.user!.userId !== review.authorId) {
      res.status(403).json({ error: 'Forbidden: you can only delete your own reviews.' })
      return
    }

    await prisma.review.delete({ where: { id: reviewId } })
    audit(`User ${req.user!.userId} deleted review ${reviewId}`)
    res.status(204).send()
  } catch (error) {
    console.error('Delete review error:', error)
    res.status(500).json({ error: 'Failed to delete review.' })
  }
})

// GraphQL =============
type GraphQLContext = { user: { userId: number; email: string; username: string; role: string } | null }

const schema = createSchema<GraphQLContext>({
  typeDefs,
  resolvers: {
    Query: {
      users: (_: unknown, __: unknown, context: GraphQLContext) => {
        if (!context.user) throw new GraphQLError('Authentication required.', { extensions: { code: 'UNAUTHORIZED' } })
        return prisma.user.findMany({ include: { reviews: true } })
      },

      user: (_: unknown, { id }: { id: number }, context: GraphQLContext) => {
        if (!context.user) throw new GraphQLError('Authentication required.', { extensions: { code: 'UNAUTHORIZED' } })
        return prisma.user.findUnique({ where: { id }, include: { reviews: true } })
      },

      userDrafts: (_: unknown, { userId }: { userId: number }, context: GraphQLContext) => {
        if (!context.user) throw new GraphQLError('Authentication required.', { extensions: { code: 'UNAUTHORIZED' } })
        return prisma.review.findMany({
          where: { authorId: userId, published: false },
          include: { author: true }
        })
      },

      reviews: (_: unknown, { searchString, skip, take, orderBy }: {
        searchString?: string; skip?: number; take?: number; orderBy?: string
      }, context: GraphQLContext) => {
        if (!context.user) throw new GraphQLError('Authentication required.', { extensions: { code: 'UNAUTHORIZED' } })
        const or: Prisma.ReviewWhereInput = searchString
          ? { OR: [{ reviewText: { contains: searchString, mode: 'insensitive' } }] }
          : {}
        return prisma.review.findMany({
          where: { published: true, ...or },
          include: { author: true },
          take: take ?? undefined,
          skip: skip ?? undefined,
          orderBy: { reviewTime: orderBy as Prisma.SortOrder },
        })
      },

      review: (_: unknown, { id }: { id: number }, context: GraphQLContext) => {
        if (!context.user) throw new GraphQLError('Authentication required.', { extensions: { code: 'UNAUTHORIZED' } })
        return prisma.review.findUnique({ where: { id }, include: { author: true } })
      },
    },

    Mutation: {
      createUser: async (_: unknown, { email, username, firstName, lastName, phoneNumber, age, password }: {
        email: string; username: string; firstName: string; lastName: string;
        phoneNumber?: string; age?: number; password: string
      }, context: GraphQLContext) => {
        if (!context.user) {
          throw new GraphQLError('Authentication required.', { extensions: { code: 'UNAUTHORIZED' } })
        }
        if (context.user.role !== 'ADMIN') {
          throw new GraphQLError('Forbidden: insufficient permissions.', { extensions: { code: 'FORBIDDEN' } })
        }
        if (!password) {
          throw new GraphQLError('Password is required.', { extensions: { code: 'BAD_REQUEST' } })
        }
        const pwError = validatePassword(password)
        if (pwError) throw new GraphQLError(pwError, { extensions: { code: 'BAD_REQUEST' } })
        const hashedPassword = await bcrypt.hash(password, 10)
        try {
          return await prisma.user.create({ data: { email, username, firstName, lastName, phoneNumber, age, password: hashedPassword, mustChangePassword: true } })
        } catch (error: any) {
          if (error.code === 'P2002') {
            throw new GraphQLError('A user with this email already exists.', {
              extensions: { code: 'CONFLICT' },
            })
          }
          throw error
        }
      },

      deleteUser: async (_: unknown, { id }: { id: number }, context: GraphQLContext) => {
        if (!context.user) {
          throw new GraphQLError('Authentication required.', { extensions: { code: 'UNAUTHORIZED' } })
        }
        if (context.user.role !== 'ADMIN') {
          throw new GraphQLError('Forbidden: insufficient permissions.', { extensions: { code: 'FORBIDDEN' } })
        }
        try {
          await prisma.user.delete({ where: { id } })
          return true
        } catch (error: any) {
          if (error.code === 'P2025') {
            throw new GraphQLError('User not found.', {
              extensions: { code: 'NOT_FOUND' },
            })
          }
          if (error.code === 'P2003') {
            throw new GraphQLError('User cannot be deleted: it has related records.', {
              extensions: { code: 'CONFLICT' },
            })
          }
          throw error
        }
      },
    },
  },
})

app.use('/graphql', createYoga({
  schema,
  context: (ctx) => {
    const req = (ctx as any).req as Request | undefined
    const authHeader = req?.headers?.authorization
    if (authHeader?.startsWith('Bearer ')) {
      const payload = verifyToken(authHeader.slice(7))
      if (payload) return { user: payload }
    }
    return { user: null }
  }
}))

const PORT = process.env.PORT || 3000
app.listen(PORT, () =>
  console.log(`
🚀 Server ready at: http://localhost:${PORT}`),
)
