import express from 'express'
import cors from 'cors'
import multer from 'multer'
import { migrate, seed, db } from './database.js'
import { authenticate, requireRole, requireSchool, createToken, verifyPassword, hashPassword } from './auth.js'
import { initiatePayment, sendNotification, integrationStatus } from './adapters.js'

const app = express()
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true, credentials: true }))
app.use(express.json({ limit: '2mb' }))
const upload = multer({ dest: 'uploads/' })

async function audit(req, action, target) {
  await db.prepare('INSERT INTO audit_logs (school_id,user_id,action,target,ip_address) VALUES (?,?,?,?,?)')
    .run(req.schoolId ?? req.user?.schoolId ?? null, req.user?.sub ?? null, action, target, req.ip)
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'SCOLVIX API' }))
app.get('/api/sync/revision', authenticate, async (_req, res) => {
  const result = await db.prepare('SELECT COALESCE(MAX(id),0) AS revision FROM audit_logs').get()
  res.json({ revision: Number(result.revision) })
})
app.get('/api/integrations/status', authenticate, requireRole('SUPER_ADMIN', 'SCHOOL_ADMIN'), (_req, res) => res.json(integrationStatus()))

app.post('/api/auth/login', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = String(req.body.password || '')
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' })
  const user = await db.prepare('SELECT * FROM users WHERE email = ?').get(email)
  if (!user || user.active !== 1) return res.status(401).json({ error: 'Invalid credentials' })
  const usesSeedPlaceholder = user.password_hash === '$2b$10$example'
  const valid = usesSeedPlaceholder ? password === 'ChangeMe123!' : verifyPassword(password, user.password_hash)
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' })
  await audit({ schoolId: user.school_id, user: { sub: user.id }, ip: req.ip }, 'Login', user.email)
  res.json({ token: createToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role, schoolId: user.school_id } })
})

app.post('/api/auth/change-password', authenticate, async (req, res) => {
  const password = String(req.body.password || '')
  if (password.length < 10) return res.status(400).json({ error: 'Password must be at least 10 characters' })
  await db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hashPassword(password), req.user.sub)
  await audit(req, 'Changed password', 'Own account')
  res.json({ success: true })
})

app.use('/api', authenticate)

app.get('/api/me', async (req, res) => {
  const user = await db.prepare('SELECT id,school_id,name,email,phone,role,active FROM users WHERE id=?').get(req.user.sub)
  if (!user) return res.status(404).json({ error: 'User not found' })
  res.json(user)
})

app.get('/api/super-admin/dashboard', requireRole('SUPER_ADMIN'), async (_req, res) => {
  const schools = await db.prepare('SELECT * FROM schools').all()
  const users = await db.prepare('SELECT role,COUNT(*) AS count FROM users GROUP BY role').all()
  const students = await db.prepare('SELECT COUNT(*) AS count FROM students').get()
  res.json({
    schoolsCount: schools.length,
    activeSchools: schools.filter((school) => school.status === 'Active').length,
    pendingSchools: schools.filter((school) => school.status === 'Pending').length,
    suspendedSchools: schools.filter((school) => school.status === 'Suspended').length,
    students: Number(students.count),
    users: users.map((user) => ({ ...user, count: Number(user.count) })),
  })
})

app.get('/api/schools', requireRole('SUPER_ADMIN', 'SCHOOL_ADMIN'), requireSchool, async (req, res) => {
  if (req.user.role === 'SUPER_ADMIN') {
    return res.json(await db.prepare('SELECT * FROM schools ORDER BY created_at DESC').all())
  }
  res.json(await db.prepare('SELECT * FROM schools WHERE id=?').all(req.schoolId))
})
app.post('/api/schools', requireRole('SUPER_ADMIN'), async (req, res) => {
  const { id, name, region, schoolType = 'Private', registrationNumber, adminName, adminEmail, phone, address, plan = 'Starter' } = req.body
  if (!name || !region) return res.status(400).json({ error: 'School name and region are required' })
  const schoolId = id || `SCH-${Date.now()}`
  try {
    await db.prepare('INSERT INTO schools (id,name,region,school_type,registration_number,status,plan,admin_name,admin_email,phone,address) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .run(schoolId, name, region, schoolType, registrationNumber || null, 'Pending', plan, adminName || null, adminEmail || null, phone || null, address || null)
    await audit(req, 'Registered school', schoolId)
    res.status(201).json({ id: schoolId, name, status: 'Pending' })
  } catch (error) {
    if (error.code !== '23505') throw error
    res.status(409).json({ error: 'School registration already exists or contains invalid data' })
  }
})
app.patch('/api/schools/:id/status', requireRole('SUPER_ADMIN'), async (req, res) => {
  const status = String(req.body.status || '')
  if (!['Active', 'Pending', 'Suspended'].includes(status)) return res.status(400).json({ error: 'Invalid school status' })
  const result = await db.prepare('UPDATE schools SET status=? WHERE id=?').run(status, req.params.id)
  if (!result.changes) return res.status(404).json({ error: 'School not found' })
  await audit(req, `Changed school status to ${status}`, req.params.id)
  res.json({ id: req.params.id, status })
})

app.get('/api/students', requireRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'PARENT', 'STUDENT'), requireSchool, async (req, res) => {
  if (req.user.role === 'STUDENT') {
    const account = await db.prepare('SELECT name FROM users WHERE id=?').get(req.user.sub)
    return res.json(account ? await db.prepare('SELECT * FROM students WHERE school_id=? AND name=?').all(req.schoolId, account.name) : [])
  }
  res.json(await db.prepare('SELECT * FROM students WHERE school_id=? ORDER BY name').all(req.schoolId))
})
app.get('/api/staff', requireRole('SUPER_ADMIN', 'SCHOOL_ADMIN'), requireSchool, async (req, res) => {
  res.json(await db.prepare("SELECT id,name,email,phone,role,department,access_level,active FROM users WHERE school_id=? AND role IN ('TEACHER','SCHOOL_ADMIN') ORDER BY name").all(req.schoolId))
})
app.post('/api/staff', requireRole('SUPER_ADMIN', 'SCHOOL_ADMIN'), requireSchool, async (req, res) => {
  const { name, email, phone, role = 'TEACHER', department = 'Teaching', access = 'Standard access' } = req.body
  if (!name || !email) return res.status(400).json({ error: 'Staff name and email are required' })
  if (!['TEACHER', 'SCHOOL_ADMIN'].includes(role)) return res.status(400).json({ error: 'Invalid staff role' })
  try {
    const password = hashPassword('ChangeMe123!')
    const result = await db.prepare('INSERT INTO users (school_id,name,email,phone,password_hash,role,department,access_level) VALUES (?,?,?,?,?,?,?,?)')
      .run(req.schoolId, name, email.toLowerCase().trim(), phone || null, password, role, department, access)
    await audit(req, 'Created staff account', name)
    res.status(201).json({ id: result.lastInsertRowid, name, email, phone, role, department, access, active: 1 })
  } catch (error) {
    if (error.code !== '23505') throw error
    res.status(409).json({ error: 'Staff email already exists' })
  }
})
app.patch('/api/staff/:id', requireRole('SUPER_ADMIN', 'SCHOOL_ADMIN'), requireSchool, async (req, res) => {
  const { name, email, phone, role, department, access, active } = req.body
  const user = await db.prepare('SELECT id FROM users WHERE id=? AND school_id=?').get(req.params.id, req.schoolId)
  if (!user) return res.status(404).json({ error: 'Staff member not found' })
  await db.prepare('UPDATE users SET name=COALESCE(?,name),email=COALESCE(?,email),phone=COALESCE(?,phone),role=COALESCE(?,role),department=COALESCE(?,department),access_level=COALESCE(?,access_level),active=COALESCE(?,active) WHERE id=? AND school_id=?')
    .run(name || null, email ? email.toLowerCase().trim() : null, phone || null, role || null, department || null, access || null, active == null ? null : Number(active), req.params.id, req.schoolId)
  await audit(req, 'Updated staff account', name || String(req.params.id))
  res.json({ id: Number(req.params.id), name, email, phone, role, department, access, active })
})

app.post('/api/students', requireRole('SUPER_ADMIN', 'SCHOOL_ADMIN'), requireSchool, async (req, res) => {
  const { id, name, classId, gender, dateOfBirth, nationality, bloodGroup, allergies, medicalConditions, medications, address } = req.body
  if (!name || !classId) return res.status(400).json({ error: 'Student name and class are required' })
  const studentId = id || `STU-${Date.now()}`
  try {
    await db.prepare('INSERT INTO students (id,school_id,name,class_id,gender,date_of_birth,nationality,blood_group,allergies,medical_conditions,medications,address) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(studentId, req.schoolId, name, classId, gender || null, dateOfBirth || null, nationality || 'Ghanaian', bloodGroup || null, allergies || null, medicalConditions || null, medications || null, address || null)
    await audit(req, 'Registered student', studentId)
    res.status(201).json({ id: studentId, name, classId })
  } catch (error) {
    if (error.code !== '23505') throw error
    res.status(409).json({ error: 'Student ID already exists' })
  }
})

app.get('/api/parent/children', requireRole('PARENT'), requireSchool, async (req, res) => {
  const parent = await db.prepare('SELECT name,email,phone FROM users WHERE id=?').get(req.user.sub)
  if (!parent) return res.status(404).json({ error: 'Parent account not found' })
  const guardians = await db.prepare('SELECT DISTINCT student_id,guardian_name,relationship,phone,email FROM student_guardians WHERE phone=? OR email=?').all(parent.phone, parent.email)
  const childIds = [...new Set(guardians.map((guardian) => guardian.student_id))]
  const children = childIds.length
    ? await db.query('SELECT * FROM students WHERE school_id=$1 AND id=ANY($2::text[])', [req.schoolId, childIds]).then((result) => result.rows)
    : []
  res.json(children.map((child) => ({ ...child, guardians: guardians.filter((guardian) => guardian.student_id === child.id) })))
})

app.get('/api/classes', requireRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'PARENT'), requireSchool, async (req, res) => {
  res.json(await db.prepare('SELECT * FROM classes WHERE school_id=?').all(req.schoolId))
})

app.get('/api/attendance', requireRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'PARENT'), requireSchool, async (req, res) => {
  const { classId, date, studentId } = req.query
  let sql = 'SELECT * FROM attendance WHERE school_id=?'
  const params = [req.schoolId]
  if (classId) { sql += ' AND class_id=?'; params.push(String(classId)) }
  if (date) { sql += ' AND date=?'; params.push(String(date)) }
  if (studentId) { sql += ' AND student_id=?'; params.push(String(studentId)) }
  res.json(await db.prepare(sql).all(...params))
})
app.post('/api/attendance', requireRole('SCHOOL_ADMIN', 'TEACHER'), requireSchool, async (req, res) => {
  const { classId, date, records } = req.body
  if (!classId || !date || !Array.isArray(records) || records.length === 0) {
    return res.status(400).json({ error: 'Class, date and attendance records are required' })
  }
  await db.transaction(async (transaction) => {
    const insert = transaction.prepare('INSERT INTO attendance (school_id,class_id,student_id,date,status,recorded_by) VALUES (?,?,?,?,?,?) ON CONFLICT(class_id,student_id,date) DO UPDATE SET status=excluded.status,recorded_by=excluded.recorded_by')
    for (const row of records) await insert.run(req.schoolId, classId, row.studentId, date, row.status, req.user.sub)
  })
  await audit(req, 'Saved attendance', `${classId} · ${date}`)
  res.json({ success: true, count: records.length })
})

app.get('/api/results', requireRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'PARENT'), requireSchool, async (req, res) => {
  res.json(await db.prepare('SELECT * FROM examination_results WHERE school_id=?').all(req.schoolId))
})
app.post('/api/results', requireRole('TEACHER', 'SCHOOL_ADMIN'), requireSchool, async (req, res) => {
  const { classId, subjectId, studentId, academicYear, term, continuousAssessment = 0, examinationScore = 0, status = 'Draft' } = req.body
  if (!classId || !subjectId || !studentId || !academicYear || !term) {
    return res.status(400).json({ error: 'Class, subject, student, academic year and term are required' })
  }
  const ca = Number(continuousAssessment)
  const exam = Number(examinationScore)
  if (ca < 0 || ca > 50 || exam < 0 || exam > 50) return res.status(400).json({ error: 'Scores must be between 0 and 50' })
  const total = ca + exam
  const grade = total >= 80 ? 'A1' : total >= 70 ? 'B2' : total >= 60 ? 'C4' : total >= 50 ? 'D7' : 'F9'
  const remark = total >= 80 ? 'Excellent' : total >= 70 ? 'Very good' : total >= 60 ? 'Good' : total >= 50 ? 'Credit' : 'Needs support'
  await db.prepare('INSERT INTO examination_results (school_id,class_id,subject_id,student_id,academic_year,term,continuous_assessment,examination_score,total,grade,remark,status,submitted_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(req.schoolId, classId, subjectId, studentId, academicYear, term, ca, exam, total, grade, remark, status, req.user.sub)
  await audit(req, 'Submitted examination result', `${studentId} · ${subjectId}`)
  res.status(201).json({ studentId, total, grade, remark, status })
})
app.patch('/api/results/:id/status', requireRole('SCHOOL_ADMIN', 'SUPER_ADMIN'), requireSchool, async (req, res) => {
  const status = String(req.body.status || '')
  if (!['Draft', 'Submitted', 'Approved', 'Rejected', 'Published'].includes(status)) return res.status(400).json({ error: 'Invalid result status' })
  const result = await db.prepare('UPDATE examination_results SET status=? WHERE id=? AND school_id=?').run(status, req.params.id, req.schoolId)
  if (!result.changes) return res.status(404).json({ error: 'Result not found' })
  await audit(req, `Changed result status to ${status}`, String(req.params.id))
  res.json({ id: Number(req.params.id), status })
})

app.get('/api/assignments', requireRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'PARENT'), requireSchool, async (req, res) => {
  res.json(await db.prepare('SELECT * FROM assignments WHERE school_id=?').all(req.schoolId))
})
app.post('/api/assignments', requireRole('SCHOOL_ADMIN', 'TEACHER'), requireSchool, async (req, res) => {
  const { id, title, classId, subjectId, description, deadline } = req.body
  if (!title || !classId || !subjectId || !deadline) return res.status(400).json({ error: 'Title, class, subject and deadline are required' })
  const assignmentId = id || `ASM-${Date.now()}`
  await db.prepare('INSERT INTO assignments (id,school_id,class_id,subject_id,title,description,deadline,created_by) VALUES (?,?,?,?,?,?,?,?)')
    .run(assignmentId, req.schoolId, classId, subjectId, title, description || null, deadline, req.user.sub)
  await audit(req, 'Created assignment', title)
  res.status(201).json({ id: assignmentId, title, status: 'Open' })
})
app.post('/api/assignments/:id/submissions', requireRole('STUDENT'), requireSchool, upload.single('file'), async (req, res) => {
  const studentId = req.body.studentId || String(req.user.sub)
  if (!req.file) return res.status(400).json({ error: 'Assignment file is required' })
  await db.prepare('INSERT INTO assignment_submissions (assignment_id,student_id,file_url,status) VALUES (?,?,?,?)')
    .run(req.params.id, studentId, req.file.path, 'Submitted')
  await audit(req, 'Submitted assignment', req.params.id)
  res.status(201).json({ success: true, assignmentId: req.params.id })
})

app.post('/api/materials', requireRole('SCHOOL_ADMIN', 'TEACHER'), requireSchool, upload.single('file'), async (req, res) => {
  const { title, classId, subjectId } = req.body
  if (!title || !classId || !subjectId || !req.file) return res.status(400).json({ error: 'Title, class, subject and file are required' })
  const id = `MAT-${Date.now()}`
  await db.prepare('INSERT INTO learning_materials (id,school_id,class_id,subject_id,title,file_url,uploaded_by) VALUES (?,?,?,?,?,?,?)')
    .run(id, req.schoolId, classId, subjectId, title, req.file.path, req.user.sub)
  await audit(req, 'Uploaded learning material', title)
  res.status(201).json({ id, title, classId, subjectId })
})

app.get('/api/fees', requireRole('SCHOOL_ADMIN', 'STUDENT', 'PARENT'), requireSchool, async (req, res) => {
  res.json(await db.prepare('SELECT * FROM fees WHERE school_id=?').all(req.schoolId))
})
app.get('/api/payments', requireRole('SCHOOL_ADMIN', 'STUDENT', 'PARENT'), requireSchool, async (req, res) => {
  res.json(await db.prepare('SELECT * FROM payments WHERE school_id=? ORDER BY paid_at DESC NULLS LAST').all(req.schoolId))
})
app.post('/api/payments', requireRole('SCHOOL_ADMIN', 'STUDENT', 'PARENT'), requireSchool, async (req, res) => {
  const { studentId, amount, method, providerReference, phone } = req.body
  const value = Number(amount)
  if (!studentId || value <= 0) return res.status(400).json({ error: 'Student and a positive payment amount are required' })
  const student = await db.prepare('SELECT id FROM students WHERE id=? AND school_id=?').get(studentId, req.schoolId)
  if (!student) return res.status(404).json({ error: 'Student not found in this school' })
  const id = `PAY-${Date.now()}`
  try {
    const providerResult = await initiatePayment({ provider: method, amount: value, reference: providerReference || id, phone })
    const manualOrCompleted = providerResult.mode === 'dry-run' || ['Completed', 'Paid', 'Successful'].includes(providerResult.status)
    const status = manualOrCompleted ? 'Paid' : providerResult.status
    const paidAt = manualOrCompleted ? new Date().toISOString() : null
    await db.prepare('INSERT INTO payments (id,school_id,student_id,amount,method,provider_reference,status,paid_at) VALUES (?,?,?,?,?,?,?,?)')
      .run(id, req.schoolId, studentId, value, method || providerResult.provider, providerResult.reference, status, paidAt)
    await audit(req, status === 'Paid' ? 'Recorded payment' : 'Initiated payment', id)
    res.status(201).json({ id, status, provider: providerResult.provider, mode: providerResult.mode, reference: providerResult.reference })
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : 'Payment provider unavailable' })
  }
})

app.get('/api/notifications', requireRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'PARENT'), requireSchool, async (req, res) => {
  res.json(await db.prepare('SELECT * FROM notifications WHERE school_id IS NULL OR school_id=? ORDER BY created_at DESC').all(req.schoolId))
})
app.post('/api/notifications', requireRole('SUPER_ADMIN', 'SCHOOL_ADMIN'), requireSchool, async (req, res) => {
  const { audience, title, message, channel = 'In-app', schoolId, recipient } = req.body
  if (!audience || !title || !message) return res.status(400).json({ error: 'Audience, title and message are required' })
  const id = `NTF-${Date.now()}`
  await db.prepare('INSERT INTO notifications (id,school_id,audience,title,message,channel,created_by) VALUES (?,?,?,?,?,?,?)')
    .run(id, req.user.role === 'SUPER_ADMIN' ? schoolId || null : req.schoolId, audience, title, message, channel, req.user.sub)
  await audit(req, 'Sent notification', title)
  try {
    const delivery = await sendNotification({ channel, recipient, title, message })
    res.status(201).json({ id, title, audience, channel, delivery })
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : 'Notification provider unavailable' })
  }
})

app.get('/api/support', requireRole('SUPER_ADMIN', 'SCHOOL_ADMIN'), requireSchool, async (req, res) => {
  const tickets = req.user.role === 'SUPER_ADMIN'
    ? await db.prepare('SELECT * FROM support_tickets').all()
    : await db.prepare('SELECT * FROM support_tickets WHERE school_id=?').all(req.schoolId)
  res.json(tickets)
})
app.post('/api/support', authenticate, async (req, res) => {
  const { subject, message, priority = 'Medium' } = req.body
  if (!subject || !message) return res.status(400).json({ error: 'Subject and message are required' })
  const id = `SUP-${Date.now()}`
  await db.prepare('INSERT INTO support_tickets (id,school_id,requester_id,subject,message,priority,status) VALUES (?,?,?,?,?,?,?)')
    .run(id, req.user.schoolId || null, req.user.sub, subject, message, priority, 'Open')
  await audit(req, 'Created support ticket', id)
  res.status(201).json({ id, status: 'Open' })
})

app.get('/api/audit-logs', requireRole('SUPER_ADMIN', 'SCHOOL_ADMIN'), requireSchool, async (req, res) => {
  const logs = req.user.role === 'SUPER_ADMIN'
    ? await db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 500').all()
    : await db.prepare('SELECT * FROM audit_logs WHERE school_id=? ORDER BY created_at DESC LIMIT 500').all(req.schoolId)
  res.json(logs)
})

app.use((error, _req, res, _next) => {
  console.error(error)
  res.status(500).json({ error: 'Internal server error' })
})
app.use((_req, res) => res.status(404).json({ error: 'API route not found' }))

async function start() {
  await migrate()
  if (process.env.SEED_DEMO_DATA === 'true') await seed()
  const port = Number(process.env.PORT || 4000)
  app.listen(port, () => console.log(`SCOLVIX API listening on http://127.0.0.1:${port}`))
}

start().catch((error) => {
  console.error('Failed to start SCOLVIX API:', error)
  process.exitCode = 1
})
