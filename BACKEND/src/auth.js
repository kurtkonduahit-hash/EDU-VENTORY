import './env.js'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'

export const JWT_SECRET = process.env.JWT_SECRET || 'development-only-change-before-production'

export function hashPassword(password) { return bcrypt.hashSync(password, 12) }
export function verifyPassword(password, hash) { return bcrypt.compareSync(password, hash) }
export function createToken(user) { return jwt.sign({ sub: user.id, role: user.role, schoolId: user.school_id }, JWT_SECRET, { expiresIn: '8h', issuer: 'EduCore' }) }

export function authenticate(req, res, next) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: 'Authentication required' })
  try {
    req.user = jwt.verify(header.slice(7), JWT_SECRET, { issuer: 'EduCore' })
    next()
  } catch {
    res.status(401).json({ error: 'Invalid or expired session' })
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ error: 'Insufficient permissions' })
    next()
  }
}

export function requireSchool(req, res, next) {
  if (req.user.role === 'SUPER_ADMIN') return next()
  if (!req.user.schoolId) return res.status(403).json({ error: 'School membership required' })
  req.schoolId = req.user.schoolId
  next()
}
