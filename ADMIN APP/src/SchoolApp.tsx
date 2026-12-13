import { useEffect, useMemo, useState } from 'react'
import {
  Bell, CalendarDays, ChevronDown, ChevronRight, CircleHelp, ClipboardCheck,
  ClipboardList, Contact, CreditCard, Download, GraduationCap, LayoutDashboard, Megaphone,
  Menu, MoreHorizontal, Plus, Search, Settings, ShieldCheck, Trophy,
  UserPlus, Users, WalletCards, X,
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import './school.clean.css'

type Page = 'Dashboard' | 'Students' | 'Classes' | 'Grades & Results' | 'Fees & Payments' | 'Staff' | 'Announcements' | 'Scholarships' | 'Reports' | 'Settings'
type FeeStatus = 'Paid' | 'Partial' | 'Unpaid'

type StaffMember = {
  id: number
  name: string
  email: string
  phone: string
  role: string
  department: string
  access: string
  active: number
}

type PaymentRecord = {
  id: string
  studentId: string
  amount: number
  method: string
  date: string
}

type Student = {
  id: number
  name: string
  studentId: string
  className: string
  gender: 'Male' | 'Female'
  guardian: string
  phone: string
  guardianEmail?: string
  secondaryGuardianName?: string
  secondaryGuardianRelationship?: string
  secondaryGuardianPhone?: string
  secondaryGuardianEmail?: string
  bloodGroup?: string
  allergies?: string
  medicalConditions?: string
  medications?: string
  emergencyContactName?: string
  emergencyContactPhone?: string
  nationality?: string
  address?: string
  feeStatus: FeeStatus
  paid: number
  balance: number
  attendance: number
}

const seedStudents: Student[] = [
  { id: 1, name: 'Abena Amankwah', studentId: 'NA-2025-041', className: 'Grade 7', gender: 'Female', guardian: 'Mrs. Rose Amankwah', phone: '+233 24 448 9210', guardianEmail: 'rose.amankwah@example.com', secondaryGuardianName: 'Mr. Daniel Amankwah', secondaryGuardianRelationship: 'Father', secondaryGuardianPhone: '+233 20 508 7312', secondaryGuardianEmail: 'daniel.amankwah@example.com', bloodGroup: 'O+', allergies: 'Peanuts', medicalConditions: 'Mild asthma', medications: 'Reliever inhaler', emergencyContactName: 'Mr. Daniel Amankwah', emergencyContactPhone: '+233 20 508 7312', nationality: 'Ghanaian', address: '13 Liberation Road, Accra', feeStatus: 'Partial', paid: 3200, balance: 800, attendance: 96 },
  { id: 2, name: 'Adwoa Mensah', studentId: 'NA-2025-038', className: 'Grade 6', gender: 'Female', guardian: 'Mr. Kojo Mensah', phone: '+233 20 711 0934', feeStatus: 'Paid', paid: 4000, balance: 0, attendance: 98 },
  { id: 3, name: 'Ama Serwaa', studentId: 'NA-2025-126', className: 'Grade 3', gender: 'Female', guardian: 'Mrs. Linda Serwaa', phone: '+233 55 218 7741', feeStatus: 'Unpaid', paid: 0, balance: 4000, attendance: 91 },
  { id: 4, name: 'Daniel Kofi', studentId: 'NA-2025-084', className: 'Grade 5', gender: 'Male', guardian: 'Mr. Kofi Owusu', phone: '+233 24 634 1028', feeStatus: 'Paid', paid: 4000, balance: 0, attendance: 97 },
  { id: 5, name: 'Esi Boateng', studentId: 'NA-2025-052', className: 'Grade 2', gender: 'Female', guardian: 'Mrs. Grace Boateng', phone: '+233 27 190 3442', feeStatus: 'Partial', paid: 2400, balance: 1600, attendance: 94 },
  { id: 6, name: 'Kwame Asante', studentId: 'NA-2025-109', className: 'Grade 8', gender: 'Male', guardian: 'Mr. Samuel Asante', phone: '+233 20 538 7116', feeStatus: 'Paid', paid: 4000, balance: 0, attendance: 99 },
  { id: 7, name: 'Linda Darko', studentId: 'NA-2025-063', className: 'Grade 4', gender: 'Female', guardian: 'Mrs. Nana Darko', phone: '+233 54 817 2033', feeStatus: 'Partial', paid: 1800, balance: 2200, attendance: 88 },
  { id: 8, name: 'Nana Osei', studentId: 'NA-2025-117', className: 'Grade 9', gender: 'Male', guardian: 'Mr. Isaac Osei', phone: '+233 26 322 9870', feeStatus: 'Unpaid', paid: 600, balance: 3400, attendance: 92 },
  { id: 9, name: 'Richmond Tetteh', studentId: 'NA-2025-071', className: 'Grade 1', gender: 'Male', guardian: 'Mrs. Evelyn Tetteh', phone: '+233 50 773 1829', feeStatus: 'Paid', paid: 4000, balance: 0, attendance: 95 },
  { id: 10, name: 'Zita Addo', studentId: 'NA-2025-033', className: 'KG 2', gender: 'Female', guardian: 'Mr. Eric Addo', phone: '+233 23 409 6517', feeStatus: 'Partial', paid: 3000, balance: 1000, attendance: 93 },
]

const classes = ['Crèche', 'Nursery 1', 'Nursery 2', 'KG 1', 'KG 2', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9']

const API_BASE = 'http://127.0.0.1:4000'

async function apiFetch(path: string, options: RequestInit = {}) {
  let token = sessionStorage.getItem('educore-token')
  if (!token) {
    const login = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'school@n.edu', password: 'ChangeMe123!' }),
    })
    if (!login.ok) throw new Error('Unable to authenticate with EduCore API')
    const session = await login.json() as { token: string }
    token = session.token
    sessionStorage.setItem('educore-token', token)
  }
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options.headers },
  })
  if (!response.ok) throw new Error(await response.text())
  return response.json()
}

const enrollmentTrend = [
  { month: 'Sep', students: 1120 }, { month: 'Oct', students: 1148 }, { month: 'Nov', students: 1182 },
  { month: 'Jan', students: 1234 }, { month: 'Feb', students: 1248 }, { month: 'Mar', students: 1284 },
]

const navItems: { label: Page; icon: typeof LayoutDashboard }[] = [
  { label: 'Dashboard', icon: LayoutDashboard }, { label: 'Students', icon: Users },
  { label: 'Classes', icon: GraduationCap }, { label: 'Grades & Results', icon: ClipboardCheck },
  { label: 'Fees & Payments', icon: WalletCards }, { label: 'Staff', icon: ShieldCheck },
  { label: 'Announcements', icon: Megaphone }, { label: 'Scholarships', icon: Trophy },
  { label: 'Reports', icon: ClipboardList }, { label: 'Settings', icon: Settings },
]

const money = (value: number) => new Intl.NumberFormat('en-GH', { style: 'currency', currency: 'GHS', maximumFractionDigits: 0 }).format(value)

export default function SchoolApp() {
  const [page, setPage] = useState<Page>('Dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [academicYear, setAcademicYear] = useState('2025/2026')
  const [query, setQuery] = useState('')
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [notice, setNotice] = useState('')
  const [darkTheme, setDarkTheme] = useState(false)
  const [actionModal, setActionModal] = useState<string | null>(null)
  const [fontScale, setFontScale] = useState(100)
  const [actionContextId, setActionContextId] = useState('')
  const [staffList, setStaffList] = useState<StaffMember[]>([
    { id: 1, name: 'Akosua Mensah', email: 'school@n.edu', phone: '+233 24 111 2345', role: 'School Administrator', department: 'Administration', access: 'Full access', active: 1 },
    { id: 2, name: 'Benjamin Mensah', email: 'teacher@n.edu', phone: '+233 20 678 4421', role: 'Head of Academics', department: 'Teaching', access: 'Academic access', active: 1 },
  ])
  const [paymentRecords, setPaymentRecords] = useState<PaymentRecord[]>(() => {
    try {
      const saved = localStorage.getItem('educore-payments')
      return saved ? JSON.parse(saved) as PaymentRecord[] : []
    } catch {
      return []
    }
  })
  const [studentList, setStudentList] = useState<Student[]>(() => {
    try {
      const saved = localStorage.getItem('educore-students')
      if (!saved) return seedStudents
      const savedStudents = JSON.parse(saved) as Student[]
      return savedStudents.map((student) => {
        const seed = seedStudents.find((item) => item.id === student.id)
        return seed ? { ...seed, ...student } : student
      })
    } catch {
      return seedStudents
    }
  })

  useEffect(() => {
    let cancelled = false
    apiFetch('/api/students')
      .then((records: Array<{ id: string; name: string; class_id?: string; gender?: 'Male' | 'Female'; blood_group?: string; allergies?: string; medical_conditions?: string; medications?: string; nationality?: string; address?: string }>) => {
        if (cancelled || records.length === 0) return
        setStudentList(records.map((record, index) => ({
          id: index + 1,
          name: record.name,
          studentId: record.id,
          className: record.class_id?.replace('CLS-KG','KG ').replace('CLS-G','Grade ') || 'Grade 7',
          gender: record.gender || 'Female',
          guardian: 'Guardian record',
          phone: 'Not recorded',
          bloodGroup: record.blood_group,
          allergies: record.allergies,
          medicalConditions: record.medical_conditions,
          medications: record.medications,
          nationality: record.nationality,
          address: record.address,
          feeStatus: 'Unpaid', paid: 0, balance: 4000, attendance: 100,
        })))
      })
      .catch(() => {})
    apiFetch('/api/fees')
      .then((fees: Array<{ student_id: string; amount: number }>) => {
        if (cancelled) return
        apiFetch('/api/payments')
          .then((payments: Array<{ id: string; student_id: string; amount: number; method: string; status: string; paid_at?: string }>) => {
            if (cancelled) return
            setPaymentRecords(payments.map((payment) => ({
              id: payment.id,
              studentId: payment.student_id,
              amount: payment.amount,
              method: payment.method,
              date: payment.paid_at ? new Date(payment.paid_at).toLocaleDateString('en-GH') : 'Recent',
            })))
            setStudentList((current) => current.map((student) => {
              const fee = fees.find((item) => item.student_id === student.studentId)
              const paid = payments.filter((item) => item.student_id === student.studentId && item.status === 'Paid').reduce((sum, item) => sum + item.amount, 0)
              const feeAmount = fee?.amount ?? 4000
              const balance = Math.max(0, feeAmount - paid)
              return { ...student, paid, balance, feeStatus: balance === 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid' }
            }))
          })
          .catch(() => {})
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let cancelled = false
    apiFetch('/api/staff')
      .then((records: Array<{ id: number; name: string; email: string; phone: string; role: string; department: string; access_level: string; active: number }>) => {
        if (!cancelled) setStaffList(records.map((record) => ({ id: record.id, name: record.name, email: record.email, phone: record.phone ?? '', role: record.role === 'SCHOOL_ADMIN' ? 'School Administrator' : 'Teacher', department: record.department ?? 'Teaching', access: record.access_level ?? 'Standard access', active: record.active })))
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let lastRevision = -1
    const reconcile = async () => {
      try {
        const revision = await apiFetch('/api/sync/revision') as { revision: number }
        if (revision.revision === lastRevision) return
        lastRevision = revision.revision
        const [students, fees, payments] = await Promise.all([apiFetch('/api/students'), apiFetch('/api/fees'), apiFetch('/api/payments')])
        const liveStudents = students as Array<{ id: string; name: string; class_id?: string; gender?: 'Male' | 'Female'; blood_group?: string; allergies?: string; medical_conditions?: string; medications?: string; nationality?: string; address?: string }>
        const liveFees = fees as Array<{ student_id: string; amount: number }>
        const livePayments = payments as Array<{ id: string; student_id: string; amount: number; method: string; status: string; paid_at?: string }>
        setStudentList(liveStudents.map((record, index) => {
          const fee = liveFees.find((item) => item.student_id === record.id)
          const paid = livePayments.filter((item) => item.student_id === record.id && item.status === 'Paid').reduce((sum, item) => sum + item.amount, 0)
          const balance = Math.max(0, (fee?.amount ?? 4000) - paid)
          return { id: index + 1, name: record.name, studentId: record.id, className: record.class_id?.replace('CLS-KG', 'KG ').replace('CLS-G', 'Grade ') || 'Grade 7', gender: record.gender || 'Female', guardian: 'Guardian record', phone: 'Not recorded', bloodGroup: record.blood_group, allergies: record.allergies, medicalConditions: record.medical_conditions, medications: record.medications, nationality: record.nationality, address: record.address, feeStatus: balance === 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid', paid, balance, attendance: 100 }
        }))
        setPaymentRecords(livePayments.map((payment) => ({ id: payment.id, studentId: payment.student_id, amount: payment.amount, method: payment.method, date: payment.paid_at ? new Date(payment.paid_at).toLocaleDateString('en-GH') : 'Pending' })))
      } catch {}
    }
    void reconcile()
    const timer = window.setInterval(reconcile, 10000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!selectedStudent) return
    const updated = studentList.find((student) => student.id === selectedStudent.id)
    if (updated && (updated.paid !== selectedStudent.paid || updated.balance !== selectedStudent.balance || updated.feeStatus !== selectedStudent.feeStatus)) {
      setSelectedStudent(updated)
    }
  }, [studentList, selectedStudent])

  const filteredStudents = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return [...studentList].filter((student) => !needle || [student.name, student.studentId, student.className, student.guardian].some((value) => value.toLowerCase().includes(needle))).sort((a, b) => a.name.localeCompare(b.name))
  }, [query, studentList])

  function navigate(nextPage: Page) {
    setPage(nextPage)
    setMobileOpen(false)
  }

  function quickAction(action: string) {
    setActionModal(action)
  }

  return (
    <div className={`school-app ${darkTheme ? 'dark-theme' : ''}`} style={{ '--school-font-scale': fontScale / 100 } as React.CSSProperties}>
      <aside className={`school-sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="school-brand">
          <div className="school-brand-mark"><GraduationCap size={25} /></div>
          <div><strong>EduCore</strong><small>School Administration</small></div>
        </div>

        <button className="mobile-close" aria-label="Close menu" onClick={() => setMobileOpen(false)}><X size={18} /></button>
        <div className="school-nav-label">MAIN MENU</div>
        <nav className="school-nav" aria-label="School administration">
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} className={page === label ? 'active' : ''} onClick={() => navigate(label)}>
              <Icon size={18} /><span>{label}</span>{label === 'Announcements' && <i className="nav-notification">3</i>}
            </button>
          ))}
        </nav>

        <div className="sidebar-academic">
          <label>Academic year</label>
          <select value={academicYear} onChange={(event) => setAcademicYear(event.target.value)}>
            <option>2025/2026</option><option>2024/2025</option><option>2023/2024</option>
          </select>
        </div>
        <div className="sidebar-support">
          <button onClick={() => setNotice('Support request form opened')}><CircleHelp size={17} /><span>Need help?</span></button>
          <button onClick={() => setNotice('Support contact: support@educore.app')}><Contact size={17} /><span>Contact support</span></button>
        </div>
      </aside>
      {mobileOpen && <button className="sidebar-overlay" aria-label="Close menu" onClick={() => setMobileOpen(false)} />}

      <main className="school-main">
        <header className="school-topbar">
          <button className="school-menu-button" aria-label="Open menu" onClick={() => setMobileOpen(true)}><Menu size={20} /></button>
          <div className="school-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search students, staff, or records..." /></div>
          <div className="topbar-actions">
            <button className="font-control" aria-label="Decrease text size" onClick={() => setFontScale((value) => Math.max(90, value - 10))}>A−</button>
            <button className="font-control" aria-label="Increase text size" onClick={() => setFontScale((value) => Math.min(120, value + 10))}>A+</button>
            <button className="topbar-icon" aria-label="Notifications" onClick={() => navigate('Announcements')}><Bell size={19} /><i>3</i></button>
            <div className="school-profile"><div className="profile-avatar">AM</div><div><strong>Akosua Mensah</strong><small>School Administrator</small></div><ChevronDown size={15} /></div>
          </div>
        </header>

        <div className="school-content">
          {page === 'Dashboard' && <Dashboard academicYear={academicYear} navigate={navigate} quickAction={quickAction} students={studentList} />}
          {page === 'Students' && <StudentsView students={filteredStudents} query={query} setQuery={setQuery} onSelect={setSelectedStudent} onAdd={() => setActionModal('student')} />}
          {page === 'Classes' && <ClassesView students={studentList} onSelect={setSelectedStudent} onAction={setActionModal} />}
          {page === 'Grades & Results' && <GradesView onEnter={() => setActionModal('grades')} onNotice={setNotice} />}
          {page === 'Fees & Payments' && <FeesView students={studentList} onRecord={() => setActionModal('payment')} />}
          {page === 'Staff' && <StaffView staff={staffList} onAdd={() => { setActionContextId(''); setActionModal('staff') }} onEdit={(staffMember) => { setActionContextId(String(staffMember.id)); setActionModal('staff') }} onManageRoles={() => setActionModal('roles')} />}
          {page === 'Announcements' && <AnnouncementsView onPost={() => setActionModal('announcement')} />}
          {page === 'Scholarships' && <ScholarshipsView />}
          {page === 'Reports' && <ReportsView students={studentList} />}
          {page === 'Settings' && <SettingsView darkTheme={darkTheme} setDarkTheme={setDarkTheme} />}
        </div>
      </main>

      {selectedStudent && <StudentDetail student={selectedStudent} onClose={() => setSelectedStudent(null)} onAction={(action, contextId) => { setActionContextId(contextId ?? ''); setActionModal(action) }} />}
      {actionModal && <ActionModal action={actionModal} contextId={actionContextId} paymentRecords={paymentRecords} onClose={() => setActionModal(null)} onNotice={setNotice} students={studentList} staff={staffList} onSaveStaff={(details) => {
        const staffId = actionContextId ? Number(actionContextId) : null
        apiFetch(staffId ? `/api/staff/${staffId}` : '/api/staff', {
          method: staffId ? 'PATCH' : 'POST',
          body: JSON.stringify(details),
        }).then((saved: StaffMember) => {
          setStaffList((current) => {
            if (staffId) return current.map((staffMember) => staffMember.id === staffId ? { ...staffMember, name: details.name, email: details.email, phone: details.phone, role: details.role, department: details.department, access: details.access, active: details.active } : staffMember)
            return [{ id: saved.id, name: details.name, email: details.email, phone: details.phone, role: details.role, department: details.department, access: details.access, active: 1 }, ...current]
          })
          setNotice(staffId ? 'Staff details updated' : 'Staff member added')
        }).catch((error) => setNotice(error instanceof Error ? error.message : 'Unable to save staff member'))
      }} onSaveStudent={(details) => {
        const studentId = details.uniqueId || `NA-${new Date().getFullYear()}-${String(studentList.length + 1).padStart(3, '0')}`
        apiFetch('/api/students', {
          method: 'POST',
          body: JSON.stringify({ id: studentId, name: details.fullName, classId: details.className, gender: details.gender, nationality: details.nationality, bloodGroup: details.bloodGroup, allergies: details.allergies, medicalConditions: details.medicalConditions, medications: details.medications, address: details.address }),
        }).then(() => {
          setStudentList((current) => {
            const existing = current.find((student) => student.studentId.toUpperCase() === studentId.toUpperCase())
            if (existing) return current.map((student) => student.id === existing.id ? { ...student, name: details.fullName || student.name, className: details.className, gender: details.gender, guardian: details.guardianName || student.guardian, phone: details.guardianPhone || student.phone, guardianEmail: details.guardianEmail, secondaryGuardianName: details.secondaryGuardianName, secondaryGuardianRelationship: details.secondaryGuardianRelationship, secondaryGuardianPhone: details.secondaryGuardianPhone, secondaryGuardianEmail: details.secondaryGuardianEmail, bloodGroup: details.bloodGroup, allergies: details.allergies, medicalConditions: details.medicalConditions, medications: details.medications, emergencyContactName: details.emergencyContactName, emergencyContactPhone: details.emergencyContactPhone, nationality: details.nationality, address: details.address } : student)
            return [{ id: Math.max(0, ...current.map((student) => student.id)) + 1, name: details.fullName, studentId, className: details.className, gender: details.gender, guardian: details.guardianName, phone: details.guardianPhone, guardianEmail: details.guardianEmail, secondaryGuardianName: details.secondaryGuardianName, secondaryGuardianRelationship: details.secondaryGuardianRelationship, secondaryGuardianPhone: details.secondaryGuardianPhone, secondaryGuardianEmail: details.secondaryGuardianEmail, bloodGroup: details.bloodGroup, allergies: details.allergies, medicalConditions: details.medicalConditions, medications: details.medications, emergencyContactName: details.emergencyContactName, emergencyContactPhone: details.emergencyContactPhone, nationality: details.nationality, address: details.address, feeStatus: 'Unpaid' as FeeStatus, paid: 0, balance: 4000, attendance: 100 }, ...current]
          })
          setNotice('Student saved')
        }).catch((error) => setNotice(error instanceof Error ? error.message : 'Unable to save student'))
      }} onPayment={(studentId, amount, method) => {
        apiFetch('/api/payments', {
          method: 'POST',
          body: JSON.stringify({ studentId, amount, method: method ?? 'Recorded payment' }),
        }).then(() => {
          setPaymentRecords((current) => [{ id: crypto.randomUUID(), studentId, amount, method: method ?? 'Recorded payment', date: new Date().toLocaleDateString('en-GH') }, ...current])
          setStudentList((current) => current.map((student) => {
            if (student.studentId.toUpperCase() !== studentId.trim().toUpperCase()) return student
            const nextPaid = student.paid + amount
            const nextBalance = Math.max(0, student.balance - amount)
            return { ...student, paid: nextPaid, balance: nextBalance, feeStatus: nextBalance === 0 ? 'Paid' : nextPaid > 0 ? 'Partial' : 'Unpaid' }
          }))
          setNotice('Payment recorded')
        }).catch((error) => setNotice(error instanceof Error ? error.message : 'Unable to record payment'))
      }} />}
      {notice && <div className="school-toast"><span><ShieldCheck size={15} /></span>{notice}<button aria-label="Dismiss" onClick={() => setNotice('')}><X size={14} /></button></div>}
    </div>
  )
}

function PageHeading({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return <div className="school-page-heading"><div><div className="school-eyebrow"><span /> NORTHFIELD ACADEMY <b>/</b> 2025–2026</div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>
}

function Metric({ icon, tone, label, value, detail }: { icon: React.ReactNode; tone: string; label: string; value: string; detail: string }) {
  return <article className="school-metric"><div className={`school-metric-icon ${tone}`}>{icon}</div><div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div><button aria-label={`More about ${label}`}><MoreHorizontal size={16} /></button></article>
}

function Dashboard({ academicYear, navigate, quickAction, students }: { academicYear: string; navigate: (page: Page) => void; quickAction: (label: string) => void; students: Student[] }) {
  const paid = students.reduce((total, student) => total + student.paid, 0)
  const outstanding = students.reduce((total, student) => total + student.balance, 0)
  const feeTotal = paid + outstanding
  const paidPercent = feeTotal ? Math.round(paid / feeTotal * 100) : 0
  const feeData = [{ name: 'Paid', value: paidPercent }, { name: 'Outstanding', value: 100 - paidPercent }]
  const activities = [
    ['Student admission completed', 'Nana Osei · Grade 9', '12 min ago', 'blue'],
    ['Fee payment recorded', 'Ama Serwaa · GH¢ 800', '28 min ago', 'green'],
    ['Grade sheet submitted', 'Grade 7 · Mathematics', '1 hr ago', 'violet'],
    ['Announcement published', 'Term 2 examination notice', '2 hrs ago', 'amber'],
  ]

  return <>
    <PageHeading title="Dashboard" subtitle="A live overview of your school's academic and administrative operations." action={<button className="school-secondary"><CalendarDays size={15} /> Term 2 · {academicYear} <ChevronDown size={14} /></button>} />
    <section className="school-metrics">
      <Metric icon={<Users size={21} />} tone="blue" label="Total enrollment" value="1,284" detail="↗ 3.8% from last term" />
      <Metric icon={<WalletCards size={21} />} tone="orange" label="Fees outstanding" value={money(outstanding)} detail="326 students with balances" />
      <Metric icon={<ClipboardCheck size={21} />} tone="violet" label="Grades awaiting approval" value="47" detail="12 subject sheets pending" />
      <Metric icon={<CalendarDays size={21} />} tone="green" label="Upcoming deadlines" value="6" detail="Next 14 days" />
    </section>

    <section className="school-dashboard-grid">
      <div className="school-panel enrollment-panel">
        <div className="school-panel-heading"><div><h2>Enrollment trends</h2><p>Student population across the academic year</p></div><button>2025/2026 <ChevronDown size={13} /></button></div>
        <div className="enrollment-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={enrollmentTrend} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}><defs><linearGradient id="studentFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2877e8" stopOpacity=".18"/><stop offset="100%" stopColor="#2877e8" stopOpacity="0"/></linearGradient></defs><CartesianGrid stroke="#edf1f6" vertical={false}/><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill:'#8a97aa', fontSize:10 }}/><YAxis axisLine={false} tickLine={false} tick={{ fill:'#8a97aa', fontSize:10 }} domain={[900, 1300]} /><Tooltip contentStyle={{border:'1px solid #e5ebf3',borderRadius:7}}/><Area type="monotone" dataKey="students" stroke="#2877e8" strokeWidth={2.5} fill="url(#studentFill)" /></AreaChart></ResponsiveContainer></div>
      </div>

      <div className="school-panel fees-panel">
        <div className="school-panel-heading"><div><h2>Fees overview</h2><p>Collected against receivable fees</p></div><button aria-label="Open fees"><ChevronRight size={15} /></button></div>
        <div className="fee-donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={feeData} dataKey="value" innerRadius="68%" outerRadius="92%" paddingAngle={3} stroke="none"><Cell fill="#2877e8"/><Cell fill="#edf1f6"/></Pie><Tooltip formatter={(value) => [`${value}%`, 'Fees']} /></PieChart></ResponsiveContainer><div><strong>{paidPercent}%</strong><small>collected</small></div></div>
        <div className="fee-totals"><div><i className="paid-dot"/><span><small>Total paid</small><strong>{money(paid)}</strong></span></div><div><i className="owed-dot"/><span><small>Outstanding</small><strong>{money(outstanding)}</strong></span></div></div>
      </div>

      <div className="school-panel activity-panel">
        <div className="school-panel-heading"><div><h2>Recent activity</h2><p>Latest updates across the school</p></div><button className="link-button" onClick={() => navigate('Reports')}>View all <ChevronRight size={14}/></button></div>
        <div className="activity-feed">{activities.map(([title, detail, time, tone]) => <div className="activity-row" key={title}><span className={`activity-dot ${tone}`} /><div><strong>{title}</strong><small>{detail}</small></div><time>{time}</time></div>)}</div>
      </div>
    </section>

    <section className="school-bottom-grid">
      <div className="school-panel quick-panel">
        <div className="school-panel-heading"><div><h2>Quick actions</h2><p>Frequently used administration tasks</p></div></div>
        <div className="quick-grid">
          <button onClick={() => quickAction('student')}><span className="quick-blue"><UserPlus size={19}/></span><strong>Add student</strong></button>
          <button onClick={() => quickAction('Timetable creator')}><span className="quick-violet"><CalendarDays size={19}/></span><strong>Create timetable</strong></button>
          <button onClick={() => quickAction('grades')}><span className="quick-green"><ClipboardCheck size={19}/></span><strong>Enter grades</strong></button>
          <button onClick={() => quickAction('payment')}><span className="quick-amber"><CreditCard size={19}/></span><strong>Record payment</strong></button>
          <button onClick={() => quickAction('announcement')}><span className="quick-red"><Megaphone size={19}/></span><strong>Post announcement</strong></button>
        </div>
      </div>

      <div className="school-panel deadlines-panel">
        <div className="school-panel-heading"><div><h2>Upcoming deadlines</h2><p>Items requiring your attention</p></div><button className="link-button">View calendar <ChevronRight size={14}/></button></div>
        <div className="deadline-list">
          <Deadline date="18" month="MAR" title="Term 2 examination timetable" detail="Administration · 2 days left" tone="red" />
          <Deadline date="21" month="MAR" title="Submit continuous assessment" detail="Grade 6–9 · 5 days left" tone="amber" />
          <Deadline date="24" month="MAR" title="Staff meeting and reports" detail="All teaching staff" tone="blue" />
        </div>
      </div>
    </section>
  </>
}

function Deadline({ date, month, title, detail, tone }: { date: string; month: string; title: string; detail: string; tone: string }) {
  return <div className="deadline-row"><div className={`deadline-date ${tone}`}><strong>{date}</strong><small>{month}</small></div><div><strong>{title}</strong><small>{detail}</small></div><ChevronRight size={15}/></div>
}

function StudentsView({ students, query, setQuery, onSelect, onAdd }: { students: Student[]; query: string; setQuery: (value: string) => void; onSelect: (student: Student) => void; onAdd: () => void }) {
  return <>
    <PageHeading title="Students" subtitle="Manage the complete student directory and guardian records." action={<button className="school-primary" onClick={onAdd}><Plus size={16}/> Add student</button>} />
    <section className="school-panel management-panel">
      <div className="management-toolbar"><div><strong>{students.length} students</strong><span>Current academic year</span></div><div className="school-inline-search"><Search size={15}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, ID, class..." /></div></div>
      <div className="table-wrap"><table className="school-table"><thead><tr><th>STUDENT</th><th>STUDENT ID</th><th>CLASS</th><th>GUARDIAN</th><th>FEE STATUS</th><th>ATTENDANCE</th><th></th></tr></thead><tbody>{students.map((student) => <tr key={student.id}><td><button className="student-name" onClick={() => onSelect(student)}><span>{student.name.split(' ').map((part) => part[0]).join('').slice(0,2)}</span><strong>{student.name}</strong></button></td><td>{student.studentId}</td><td><span className="class-pill">{student.className}</span></td><td><div className="guardian-cell"><strong>{student.guardian}</strong><small>{student.phone}</small></div></td><td><FeeBadge status={student.feeStatus} /></td><td><div className="attendance"><strong>{student.attendance}%</strong><span><i style={{width:`${student.attendance}%`}} /></span></div></td><td><button className="row-more" aria-label={`Open ${student.name}`} onClick={() => onSelect(student)}><ChevronRight size={16}/></button></td></tr>)}</tbody></table></div>
    </section>
  </>
}

function FeeBadge({ status }: { status: FeeStatus }) {
  return <span className={`fee-badge ${status.toLowerCase()}`}><i />{status}</span>
}

function StudentDetail({ student, onClose, onAction }: { student: Student; onClose: () => void; onAction: (action: string, contextId?: string) => void }) {
  return <div className="school-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="school-modal student-detail-modal"><div className="school-modal-header"><div className="student-modal-avatar">{student.name.split(' ').map((part) => part[0]).join('').slice(0,2)}</div><div><h2>{student.name}</h2><p>{student.studentId} · {student.className}</p></div><button aria-label="Close" onClick={onClose}><X size={18}/></button></div><div className="student-detail-grid"><div><span>Nationality</span><strong>{student.nationality ?? 'Ghanaian'}</strong></div><div><span>Blood group</span><strong>{student.bloodGroup ?? 'Not recorded'}</strong></div><div><span>Attendance</span><strong>{student.attendance}%</strong></div><div><span>Fee balance</span><strong>{money(student.balance)}</strong></div></div><div className="student-detail-sections"><section><h3>Primary guardian</h3><div><span>Name</span><strong>{student.guardian}</strong></div><div><span>Phone</span><strong>{student.phone}</strong></div><div><span>Email</span><strong>{student.guardianEmail ?? 'Not recorded'}</strong></div></section><section><h3>Secondary guardian</h3><div><span>Name</span><strong>{student.secondaryGuardianName ?? 'Not recorded'}</strong></div><div><span>Relationship</span><strong>{student.secondaryGuardianRelationship ?? 'Not recorded'}</strong></div><div><span>Phone</span><strong>{student.secondaryGuardianPhone ?? 'Not recorded'}</strong></div><div><span>Email</span><strong>{student.secondaryGuardianEmail ?? 'Not recorded'}</strong></div></section><section><h3>Medical information</h3><div><span>Allergies</span><strong>{student.allergies ?? 'None recorded'}</strong></div><div><span>Medical conditions</span><strong>{student.medicalConditions ?? 'None recorded'}</strong></div><div><span>Medications</span><strong>{student.medications ?? 'None recorded'}</strong></div></section><section><h3>Emergency contact</h3><div><span>Contact name</span><strong>{student.emergencyContactName ?? 'Not recorded'}</strong></div><div><span>Contact phone</span><strong>{student.emergencyContactPhone ?? 'Not recorded'}</strong></div><div><span>Home address</span><strong>{student.address ?? 'Not recorded'}</strong></div></section></div><div className="student-detail-actions"><button className="school-secondary" onClick={() => onAction('grades')}>View grades</button><button className="school-secondary" onClick={() => onAction('fee-history', student.studentId)}>View fee history</button><button className="school-secondary" onClick={() => onAction('student', student.studentId)}><UserPlus size={15}/> Update student profile</button><button className="school-primary" onClick={() => onAction('payment', student.studentId)}><CreditCard size={15}/> Record payment</button></div></section></div>
}

function ClassesView({ students, onSelect, onAction }: { students: Student[]; onSelect: (student: Student) => void; onAction: (action: string) => void }) {
  const [selectedClass, setSelectedClass] = useState('Grade 7')
  const classStudents = students.filter((student) => student.className === selectedClass)
  return <>
    <PageHeading title="Classes" subtitle="View class groups, teachers, enrollment and student records." />
    <section className="class-layout"><div className="class-list">{classes.map((className, index) => <button key={className} className={selectedClass === className ? 'active' : ''} onClick={() => setSelectedClass(className)}><span>{className}</span><small>{[22,18,20,25,24,28,31,30,29,32,31,30,28,27][index]} students</small><ChevronRight size={15}/></button>)}</div>
      <div className="school-panel class-detail"><div className="class-detail-header"><div><h2>{selectedClass}</h2><p>{classStudents.length ? '2' : '1'} teacher assigned · {classStudents.length || 30} students</p></div><button className="school-secondary" onClick={() => onAction('class')}>Manage class</button></div>
        {classStudents.length ? <div className="class-student-list">{classStudents.map((student) => <button key={student.id} onClick={() => onSelect(student)}><span>{student.name.split(' ').map((part) => part[0]).join('')}</span><div><strong>{student.name}</strong><small>{student.studentId}</small></div><FeeBadge status={student.feeStatus}/><ChevronRight size={15}/></button>)}</div> : <div className="class-empty"><Users size={30}/><strong>{selectedClass} class</strong><p>Student list for this class will appear here.</p><button className="school-primary" onClick={() => onAction('assign')}><Plus size={15}/> Assign students</button></div>}
      </div>
    </section>
  </>
}

function GradesView({ onEnter, onNotice }: { onEnter: () => void; onNotice?: (message: string) => void }) {
  const [selectedClass, setSelectedClass] = useState('Grade 7')
  const [published, setPublished] = useState(false)
  const [reviewSheet, setReviewSheet] = useState<string | null>(null)
  const [sheetStatuses, setSheetStatuses] = useState<Record<string, 'Awaiting approval' | 'Approved'>>({
    Mathematics: 'Awaiting approval',
    'English Language': 'Approved',
    'Integrated Science': 'Awaiting approval',
    'Social Studies': 'Approved',
  })
  const [classPublication, setClassPublication] = useState<Record<string, 'Published' | 'Not published'>>({
    'Grade 7': 'Not published',
  })
  const subjectIds: Record<string,string> = {
    Mathematics: 'SUB-MATH',
    'English Language': 'SUB-ENG',
    'Integrated Science': 'SUB-SCI',
  }

  useEffect(() => {
    let cancelled = false
    const reconcileResults = async () => {
      try {
        const records = await apiFetch('/api/results') as Array<{ subject_id: string; status: string }>
        if (cancelled) return
        setSheetStatuses((current) => {
          const next = { ...current }
          Object.entries(subjectIds).forEach(([subject, subjectId]) => {
            const matches = records.filter((record) => record.subject_id === subjectId)
            if (matches.some((record) => record.status === 'Submitted')) next[subject] = 'Awaiting approval'
            if (matches.some((record) => record.status === 'Approved' || record.status === 'Published')) next[subject] = 'Approved'
          })
          return next
        })
      } catch {}
    }
    void reconcileResults()
    const timer = window.setInterval(reconcileResults, 10000)
    return () => { cancelled = true; window.clearInterval(timer) }
  }, [selectedClass])

  async function approveSubject(subject: string) {
    const records = await apiFetch('/api/results') as Array<{ id: number; subject_id: string; status: string }>
    const subjectId = subjectIds[subject]
    await Promise.all(records.filter((record) => record.subject_id === subjectId && record.status === 'Submitted').map((record) => apiFetch(`/api/results/${record.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'Approved' }) })))
    setSheetStatuses((current) => ({ ...current, [subject]: 'Approved' }))
  }

  async function publishApprovedSubjects() {
    const records = await apiFetch('/api/results') as Array<{ id: number; status: string }>
    await Promise.all(records.filter((record) => record.status === 'Approved').map((record) => apiFetch(`/api/results/${record.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'Published' }) })))
  }

  const sheets = [
    ['Mathematics', 'Mr. B. Mensah', '28/30', 'Awaiting approval'],
    ['English Language', 'Mrs. A. Owusu', '30/30', 'Approved'],
    ['Integrated Science', 'Dr. P. Tetteh', '24/30', 'Awaiting approval'],
    ['Social Studies', 'Mrs. E. Amoah', '30/30', 'Approved'],
  ]

  return <>
    <PageHeading title="Grades & Results" subtitle="Enter, review and publish academic results." action={<button className="school-primary" onClick={onEnter}><Plus size={16}/> Enter grades</button>} />
    <section className="grades-toolbar"><select value={selectedClass} onChange={(event) => setSelectedClass(event.target.value)}>{classes.map((className) => <option key={className}>{className}</option>)}</select><select defaultValue="Term 2"><option>Term 1</option><option>Term 2</option><option>Term 3</option></select><button className="school-secondary"><Download size={15}/> Export results</button></section>
    <section className="publish-grades-panel"><div><span>Report publication</span><strong>{published ? 'Approved grades published to students and guardians' : 'Approved grades awaiting bulk publication'}</strong></div><button className="school-primary publish-grades-button" onClick={()=>{const approvedCount=Object.values(sheetStatuses).filter((status)=>status==='Approved').length;if(approvedCount===0){onNotice?.('Approve at least one subject sheet before publishing');return;}void publishApprovedSubjects();setPublished(true);setClassPublication((current)=>({...current,[selectedClass]:'Published'}));localStorage.setItem('educore-published-grades', JSON.stringify({ className: selectedClass, approvedSubjects: Object.keys(sheetStatuses).filter((subject)=>sheetStatuses[subject]==='Approved'), term: 'Term 2', year: '2025/2026', publishedAt: new Date().toISOString(), deliveredVia: ['Student Portal','SMS','Email'] }));onNotice?.(`${approvedCount} approved subject sheets published to students and guardians`)}}><ClipboardCheck size={16}/> Publish grades</button></section>
    <section className="class-publication-panel"><div><div><span>Class grade publication</span><strong>{selectedClass}</strong></div><span className={`publication-status ${classPublication[selectedClass]==='Published'?'published':'not-published'}`}>{classPublication[selectedClass] ?? 'Not published'}</span></div><button className="school-secondary" onClick={()=>{onNotice?.(`${selectedClass} grade records opened for review`)}}>Review class grades</button><button className="school-primary" onClick={()=>{const approved=Object.values(sheetStatuses).every((status)=>status==='Approved');if(!approved){onNotice?.('Approve all subject sheets before publishing this class');return;}setClassPublication((current)=>({...current,[selectedClass]:'Published'}));onNotice?.(`${selectedClass} grades published`)}}>Publish class grades</button></section>
    <section className="school-panel management-panel"><div className="results-summary"><div><span>Class average</span><strong>76.8%</strong><small>+3.4% from Term 1</small></div><div><span>Highest score</span><strong>92.4%</strong><small>Ama Serwaa</small></div><div><span>Subjects pending</span><strong>2</strong><small>Awaiting approval</small></div></div><div className="table-wrap"><table className="school-table"><thead><tr><th>SUBJECT</th><th>CLASS TEACHER</th><th>SHEETS ENTERED</th><th>APPROVAL STATUS</th><th></th></tr></thead><tbody>{sheets.map(([subject, teacher, entered]) => <tr key={subject}><td><strong className="subject-name">{subject}</strong></td><td>{teacher}</td><td>{entered}</td><td><button className={`approval-badge ${sheetStatuses[subject] === 'Approved' ? 'approved' : 'pending'}`} onClick={()=>setReviewSheet(subject)}>{sheetStatuses[subject]}</button></td><td><button className="row-more"><ChevronRight size={16}/></button></td></tr>)}</tbody></table></div></section>
    {reviewSheet && <GradeReviewModal subject={reviewSheet} onClose={()=>setReviewSheet(null)} onApprove={()=>{void approveSubject(reviewSheet).then(()=>{setReviewSheet(null);onNotice?.(`${reviewSheet} grades approved`)}).catch(()=>onNotice?.(`Unable to approve ${reviewSheet} grades`))}} />}
  </>
}

function GradeReviewModal({ subject, onClose, onApprove }: { subject: string; onClose: () => void; onApprove: () => void }) {
  const seedRows = seedStudents.filter((student) => student.className === 'Grade 7').slice(0, 6)
  const [rows, setRows] = useState(seedRows.map((student, index) => ({ student, midterm: 40 + index * 2, exam: 43 + index })))

  return <div className="school-modal-backdrop" onMouseDown={(event)=>{if(event.target===event.currentTarget)onClose()}}><section className="grade-review-modal"><div className="grade-review-header"><div><span><ClipboardCheck size={18}/></span><div><h2>{subject} grade sheet</h2><p>Grade 7 · Term 2 · Review before approval</p></div></div><button aria-label="Close grade review" onClick={onClose}><X size={18}/></button></div><div className="grade-review-table-wrap"><table className="grade-review-table"><thead><tr><th>STUDENT</th><th>MIDTERM /50</th><th>END TERM /50</th><th>TOTAL /100</th><th>GRADE</th><th>REMARK</th></tr></thead><tbody>{rows.map((row,index)=>{const total=row.midterm+row.exam;const grade=total>=80?'A1':total>=70?'B2':total>=60?'C4':total>=50?'D7':'F9';const remark=total>=80?'Excellent':total>=70?'Very good':total>=60?'Good':total>=50?'Credit':'Needs support';return <tr key={row.student.id}><td><strong>{row.student.name}</strong><small>{row.student.studentId}</small></td><td><input type="number" min="0" max="50" value={row.midterm} onChange={(event)=>setRows((current)=>current.map((entry,rowIndex)=>rowIndex===index?{...entry,midterm:Math.min(50,Number(event.target.value))}:entry))}/></td><td><input type="number" min="0" max="50" value={row.exam} onChange={(event)=>setRows((current)=>current.map((entry,rowIndex)=>rowIndex===index?{...entry,exam:Math.min(50,Number(event.target.value))}:entry))}/></td><td><strong>{total}</strong></td><td><span className="grade-pill">{grade}</span></td><td>{remark}</td></tr>})}</tbody></table></div><div className="grade-review-footer"><button className="school-secondary" onClick={onClose}>Close</button><button className="school-primary" onClick={onApprove}><ShieldCheck size={16}/> Approve grades</button></div></section></div>
}

function FeesView({ students, onRecord }: { students: Student[]; onRecord: () => void }) {
  const [tab, setTab] = useState<'Overall' | 'Outstanding' | 'Unpaid' | 'Fully paid'>('Overall')
  const filtered = tab === 'Overall' ? students : tab === 'Fully paid' ? students.filter((student) => student.feeStatus === 'Paid') : tab === 'Unpaid' ? students.filter((student) => student.feeStatus === 'Unpaid') : students.filter((student) => student.balance > 0)
  return <>
    <PageHeading title="Fees & Payments" subtitle="Track balances, payments and parent follow-up." action={<button className="school-primary" onClick={onRecord}><Plus size={16}/> Record payment</button>} />
    <section className="fee-summary"><div><span>Fees collected</span><strong>{money(students.reduce((total, student) => total + student.paid, 0))}</strong><small>{students.filter((student) => student.feeStatus === 'Paid').length} accounts fully paid</small></div><div><span>Outstanding balance</span><strong>{money(students.reduce((total, student) => total + student.balance, 0))}</strong><small>{students.filter((student) => student.balance > 0).length} student accounts</small></div><div><span>Collected this month</span><strong>{money(students.reduce((total, student) => total + student.paid, 0))}</strong><small>Academic year to date</small></div></section>
    <section className="fee-tabs"><button className={tab === 'Overall' ? 'active' : ''} onClick={() => setTab('Overall')}>Overall <span>{students.length}</span></button><button className={tab === 'Outstanding' ? 'active' : ''} onClick={() => setTab('Outstanding')}>Outstanding <span>{students.filter((student) => student.balance > 0).length}</span></button><button className={tab === 'Unpaid' ? 'active' : ''} onClick={() => setTab('Unpaid')}>Not paid <span>{students.filter((student) => student.feeStatus === 'Unpaid').length}</span></button><button className={tab === 'Fully paid' ? 'active' : ''} onClick={() => setTab('Fully paid')}>Fully paid <span>{students.filter((student) => student.feeStatus === 'Paid').length}</span></button></section>
    <section className="school-panel"><div className="table-wrap"><table className="school-table"><thead><tr><th>STUDENT</th><th>CLASS</th><th>GUARDIAN</th><th>PAID</th><th>BALANCE</th><th>STATUS</th><th></th></tr></thead><tbody>{filtered.map((student) => <tr key={student.id}><td><strong className="subject-name">{student.name}</strong><small className="table-subtext">{student.studentId}</small></td><td>{student.className}</td><td><strong className="subject-name">{student.guardian}</strong><small className="table-subtext">{student.phone}</small></td><td>{money(student.paid)}</td><td><strong className="balance-text">{money(student.balance)}</strong></td><td><FeeBadge status={student.feeStatus}/></td><td><button className="row-more"><ChevronRight size={16}/></button></td></tr>)}</tbody></table></div></section>
  </>
}

function StaffView({ staff, onAdd, onEdit, onManageRoles }: { staff: StaffMember[]; onAdd: () => void; onEdit: (staffMember: StaffMember) => void; onManageRoles: () => void }) {
  return <><PageHeading title="Staff" subtitle="Staff records, contacts and role-based system permissions." action={<button className="school-primary" onClick={onAdd}><Plus size={16}/> Add staff</button>} /><section className="school-panel management-panel"><div className="management-toolbar"><div><strong>{staff.length} staff members</strong><span>Active accounts and permissions</span></div><button className="school-secondary" onClick={onManageRoles}>Manage roles</button></div><div className="table-wrap"><table className="school-table"><thead><tr><th>STAFF MEMBER</th><th>ROLE</th><th>DEPARTMENT</th><th>CONTACT</th><th>SYSTEM ACCESS</th><th></th></tr></thead><tbody>{staff.map((staffMember) => <tr key={staffMember.id}><td><button className="student-name" onClick={() => onEdit(staffMember)}><span>{staffMember.name.split(' ').map((part)=>part[0]).join('').slice(0,2)}</span><strong>{staffMember.name}</strong></button></td><td>{staffMember.role}</td><td>{staffMember.department}</td><td><strong>{staffMember.phone || 'Not recorded'}</strong><small className="table-subtext">{staffMember.email}</small></td><td><span className={`permission-badge ${staffMember.active === 0 ? 'inactive' : ''}`}><ShieldCheck size={12}/>{staffMember.active === 0 ? 'Inactive' : staffMember.access}</span></td><td><button className="row-more" aria-label={`Edit ${staffMember.name}`} onClick={() => onEdit(staffMember)}><MoreHorizontal size={16}/></button></td></tr>)}</tbody></table></div></section></>
}

function AnnouncementsView({ onPost }: { onPost: () => void }) {
  const [tab,setTab]=useState<'School'|'GES'|'Regional'>('School')
  const items = tab === 'School' ? [['Term 2 examination timetable','Examinations begin on Monday, 17 March','Today']] : tab === 'GES' ? [['National basic school assessment','GES circular on assessment and reporting','Mar 10']] : [['District education meeting','All public schools to nominate a representative','Mar 08']]
  return <><PageHeading title="Announcements" subtitle="Publish school notices and receive official education updates." action={<button className="school-primary" onClick={onPost}><Plus size={16}/> Post announcement</button>} /><section className="announcement-tabs">{(['School','GES','Regional'] as const).map((name)=><button className={tab===name?'active':''} key={name} onClick={()=>setTab(name)}>{name}</button>)}</section><section className="announcement-grid">{items.map(([title,detail,time]) => <article className="school-panel announcement-card"><div className="announcement-icon"><Megaphone size={19}/></div><div><span>{tab} notice · {time}</span><h2>{title}</h2><p>{detail}</p></div><button><ChevronRight size={16}/></button></article>)}</section></>
}

function ScholarshipsView() {
  const scholarships=[
    ['Mastercard Foundation Scholars Program','Secondary and tertiary support','Closing 30 Mar 2026','Open','https://mastercardfdn.org/all/scholars/'],
    ['MTN Ghana Foundation STEM Scholarship','STEM learners and schools','Closing 12 Apr 2026','Open','https://mtn.com/gh/staying-strong-foundation/'],
    ['District Excellence Award','Top-performing basic school students','Application closed','Closed','https://ges.gov.gh/']
  ]
  return <><PageHeading title="Scholarships" subtitle="Explore scholarships and funding opportunities for learners."/><section className="scholarship-grid">{scholarships.map(([name,detail,deadline,status,link])=><article className="school-panel scholarship-card"><div className="scholarship-badge"><Trophy size={20}/></div><span className={`scholarship-status ${status==='Open'?'open':status==='Closed'?'closed':'review'}`}>{status}</span><h2>{name}</h2><p>{detail}</p><div><CalendarDays size={14}/><span>{deadline}</span></div><a className="school-secondary scholarship-link" href={link} target="_blank" rel="noreferrer">View opportunity</a></article>)}</section></>
}

function ReportsView({ students }: { students: Student[] }) {
  return <><PageHeading title="Reports" subtitle="Compare academic, financial and operational performance." action={<button className="school-secondary"><Download size={15}/> Export report</button>} /><section className="report-grid"><article className="school-panel"><h2>Academic performance</h2><p>Average performance by term</p><div className="report-bars"><div><span>Term 1</span><i><b style={{width:'68%'}}/></i><strong>68%</strong></div><div><span>Term 2</span><i><b style={{width:'77%'}}/></i><strong>77%</strong></div><div><span>Term 3</span><i><b style={{width:'82%'}}/></i><strong>82%</strong></div></div></article><article className="school-panel"><h2>Enrollment summary</h2><p>Students by academic level</p><div className="level-list"><span><b>Basic 1–3</b><strong>428</strong></span><span><b>Basic 4–6</b><strong>416</strong></span><span><b>Basic 7–9</b><strong>312</strong></span><span><b>Kindergarten</b><strong>128</strong></span></div></article><article className="school-panel"><h2>Financial summary</h2><p>Fee collection this academic year</p><div className="financial-value">{money(students.reduce((total, student) => total + student.paid, 0))}<small>Collected</small></div><div className="report-comparison"><span>Outstanding balance</span><strong>{money(students.reduce((total, student) => total + student.balance, 0))}</strong></div></article></section></>
}

function SettingsView({ darkTheme, setDarkTheme }: { darkTheme: boolean; setDarkTheme: (value: boolean) => void }) {
  return <><PageHeading title="Settings" subtitle="Configure your school's workspace and preferences."/><section className="settings-grid"><div className="school-panel settings-card"><h2>Appearance</h2><p>Choose the dashboard color theme.</p><div className="theme-options"><button className={!darkTheme?'active':''} onClick={()=>setDarkTheme(false)}><span className="light-theme"/><strong>Light</strong></button><button className={darkTheme?'active':''} onClick={()=>setDarkTheme(true)}><span className="dark-theme-preview"/><strong>Dark</strong></button></div></div><div className="school-panel settings-card"><h2>School profile</h2><p>Core information visible across EduCore.</p><label>School name<input defaultValue="Northfield Academy"/></label><label>Region<input defaultValue="Greater Accra"/></label><button className="school-primary">Save changes</button></div><div className="school-panel settings-card"><h2>Academic settings</h2><p>Manage terms and year transitions.</p><label>Current academic year<select defaultValue="2025/2026"><option>2025/2026</option><option>2026/2027</option></select></label><label>Current term<select defaultValue="Term 2"><option>Term 1</option><option>Term 2</option><option>Term 3</option></select></label><button className="school-primary">Update academic settings</button></div></section></>
}

function ActionModal({ action, contextId, paymentRecords, onClose, onNotice, students, staff, onSaveStaff, onSaveStudent, onPayment }: { action: string; contextId: string; paymentRecords: PaymentRecord[]; onClose: () => void; onNotice: (message: string) => void; students: Student[]; staff: StaffMember[]; onSaveStaff: (details: { name:string; email:string; phone:string; role:string; department:string; access:string; active:number })=>void; onSaveStudent: (details: { uniqueId:string; fullName:string; dateOfBirth:string; gender:'Male'|'Female'; className:string; nationality:string; address:string; guardianName:string; guardianRelationship:string; guardianPhone:string; guardianEmail:string; secondaryGuardianName:string; secondaryGuardianRelationship:string; secondaryGuardianPhone:string; secondaryGuardianEmail:string; bloodGroup:string; allergies:string; medicalConditions:string; medications:string; emergencyContactName:string; emergencyContactPhone:string })=>void; onPayment: (studentId: string, amount: number, method?: string) => void }) {
  const contextStudent = action === 'payment' || action === 'student' ? students.find((student) => student.studentId.toUpperCase() === contextId.trim().toUpperCase()) : undefined
  const [lookupId, setLookupId] = useState(action === 'payment' || action === 'student' ? contextId : '')
  const [studentSearch, setStudentSearch] = useState(action === 'payment' ? contextStudent?.name ?? contextId : '')
  const [lookupFound, setLookupFound] = useState(action === 'payment' && Boolean(contextStudent))
  const [lookupSearched, setLookupSearched] = useState(action === 'student' && Boolean(contextStudent))
  const [studentForm, setStudentForm] = useState({
    fullName: contextStudent?.name ?? '',
    dateOfBirth: '',
    gender: contextStudent?.gender ?? 'Female' as 'Male' | 'Female',
    className: contextStudent?.className ?? 'Grade 1',
    nationality: contextStudent?.nationality ?? 'Ghanaian',
    address: contextStudent?.address ?? '',
    guardianName: contextStudent?.guardian ?? '',
    guardianPhone: contextStudent?.phone ?? '',
    guardianEmail: contextStudent?.guardianEmail ?? '',
    guardianRelationship: 'Parent',
    secondaryGuardianName: contextStudent?.secondaryGuardianName ?? '',
    secondaryGuardianRelationship: contextStudent?.secondaryGuardianRelationship ?? 'Secondary guardian',
    secondaryGuardianPhone: contextStudent?.secondaryGuardianPhone ?? '',
    secondaryGuardianEmail: contextStudent?.secondaryGuardianEmail ?? '',
    bloodGroup: contextStudent?.bloodGroup ?? '',
    allergies: contextStudent?.allergies ?? '',
    medicalConditions: contextStudent?.medicalConditions ?? '',
    medications: contextStudent?.medications ?? '',
    emergencyContactName: contextStudent?.emergencyContactName ?? '',
    emergencyContactPhone: contextStudent?.emergencyContactPhone ?? '',
  })
  const contextStaff = action === 'staff' ? staff.find((staffMember) => String(staffMember.id) === contextId) : undefined
  const [staffForm, setStaffForm] = useState({
    name: contextStaff?.name ?? '', email: contextStaff?.email ?? '', phone: contextStaff?.phone ?? '',
    role: contextStaff?.role ?? 'Teacher', department: contextStaff?.department ?? 'Teaching',
    access: contextStaff?.access ?? 'Standard access', active: contextStaff?.active ?? 1,
  })
  const [audiences, setAudiences] = useState({ students: true, teachers: true, parents: false })
  const [gradeRows, setGradeRows] = useState(students.slice(0, 6).map((student, index) => ({ student, mid: 40 + index * 2, exam: 43 + index, attendance: 92 - index })))
  const [selectedClass, setSelectedClass] = useState('Grade 7')
  const [subject, setSubject] = useState('Mathematics')
  const [paymentAmount, setPaymentAmount] = useState<number | ''>('')
  const [paymentMethod, setPaymentMethod] = useState('Cash')

  const titleMap: Record<string, string> = {
    student: contextId ? 'Update student profile' : 'Register or transfer a student', grades: 'Enter grades', timetable: 'Create class timetable', payment: 'Record fee payment',
    announcement: 'Post an announcement', staff: contextId ? 'Edit staff details' : 'Add staff member', roles: 'Manage staff roles', class: 'Manage class', assign: 'Assign students',
    'fee-history': 'Student fee history',
  }
  const title = titleMap[action] ?? 'Administration action'

  function submit(message: string) {
    if (action === 'staff') {
      if (!staffForm.name.trim() || !staffForm.email.trim()) {
        onNotice('Complete staff name and email')
        return
      }
      onSaveStaff({ name: staffForm.name.trim(), email: staffForm.email.trim(), phone: staffForm.phone.trim(), role: staffForm.role === 'School Administrator' ? 'SCHOOL_ADMIN' : 'TEACHER', department: staffForm.department, access: staffForm.access, active: staffForm.active })
      onClose()
      return
    }
    if (action === 'student') {
      if (!studentForm.fullName.trim() || !studentForm.guardianName.trim() || !studentForm.guardianPhone.trim()) {
        onNotice('Complete student name, primary guardian and guardian phone')
        return
      }
      onSaveStudent({ uniqueId: lookupId, fullName: studentForm.fullName, dateOfBirth: studentForm.dateOfBirth, gender: studentForm.gender as 'Male'|'Female', className: studentForm.className, nationality: studentForm.nationality, address: studentForm.address, guardianName: studentForm.guardianName, guardianRelationship: studentForm.guardianRelationship, guardianPhone: studentForm.guardianPhone, guardianEmail: studentForm.guardianEmail, secondaryGuardianName: studentForm.secondaryGuardianName, secondaryGuardianRelationship: studentForm.secondaryGuardianRelationship, secondaryGuardianPhone: studentForm.secondaryGuardianPhone, secondaryGuardianEmail: studentForm.secondaryGuardianEmail, bloodGroup: studentForm.bloodGroup, allergies: studentForm.allergies, medicalConditions: studentForm.medicalConditions, medications: studentForm.medications, emergencyContactName: studentForm.emergencyContactName, emergencyContactPhone: studentForm.emergencyContactPhone })
      onNotice(lookupFound ? 'Student record updated successfully' : 'New student registered successfully')
      onClose()
      return
    }
    if (action === 'payment') {
      const record = students.find((student) => student.studentId.toUpperCase() === lookupId.trim().toUpperCase())
      const amount = Math.max(0, Number(paymentAmount))
      if (!record) {
        onNotice('Enter a recognized student unique ID')
        return
      }
      if (amount <= 0) {
        onNotice('Enter an amount greater than zero')
        return
      }
      onPayment(record.studentId, Math.min(amount, record.balance), paymentMethod)
      onNotice(`GH¢ ${amount.toLocaleString()} payment recorded by ${paymentMethod}`)
      onClose()
      return
    }
    onNotice(message)
    onClose()
  }

  function findStudentRecord() {
    const normalizedId = lookupId.trim().toUpperCase()
    const record = students.find((student) => student.studentId.toUpperCase() === normalizedId)
    setLookupSearched(true)

    if (record) {
      const studentDetails: Record<string, { dateOfBirth: string; address: string; guardianEmail: string }> = {
        'NA-2025-041': { dateOfBirth: '2014-06-18', address: '13 Liberation Road, Accra', guardianEmail: 'rose.amankwah@example.com' },
        'NA-2025-038': { dateOfBirth: '2014-02-11', address: '8 Nii Amon Kotei Street, Accra', guardianEmail: 'kojo.mensah@example.com' },
        'NA-2025-126': { dateOfBirth: '2016-09-03', address: '27 East Legon, Accra', guardianEmail: 'linda.serwaa@example.com' },
        'NA-2025-084': { dateOfBirth: '2015-04-22', address: '5 Adenta Avenue, Accra', guardianEmail: 'kofi.owusu@example.com' },
        'NA-2025-052': { dateOfBirth: '2017-01-14', address: '19 Kasoa Road, Accra', guardianEmail: 'grace.boateng@example.com' },
        'NA-2025-109': { dateOfBirth: '2013-12-08', address: '42 Tema Community 2, Tema', guardianEmail: 'samuel.asante@example.com' },
        'NA-2025-063': { dateOfBirth: '2015-11-27', address: '6 Madina Estate, Accra', guardianEmail: 'nana.darko@example.com' },
        'NA-2025-117': { dateOfBirth: '2012-08-16', address: '11 Lapaz, Accra', guardianEmail: 'isaac.osei@example.com' },
        'NA-2025-071': { dateOfBirth: '2018-03-09', address: '22 Teshie, Accra', guardianEmail: 'evelyn.tetteh@example.com' },
        'NA-2025-033': { dateOfBirth: '2019-05-20', address: '3 Spintex Road, Accra', guardianEmail: 'eric.addo@example.com' },
      }
      const details = studentDetails[record.studentId] ?? { dateOfBirth: '2015-01-01', address: '', guardianEmail: '' }
      setLookupFound(true)
      setStudentForm({
        fullName: record.name,
        dateOfBirth: details.dateOfBirth,
        gender: record.gender,
        className: record.className,
        guardianName: record.guardian,
        guardianPhone: record.phone,
        guardianEmail: details.guardianEmail,
        guardianRelationship: 'Primary guardian',
        nationality: record.nationality ?? 'Ghanaian',
        address: details.address,
        secondaryGuardianName: record.secondaryGuardianName ?? '',
        secondaryGuardianRelationship: record.secondaryGuardianRelationship ?? 'Secondary guardian',
        secondaryGuardianPhone: record.secondaryGuardianPhone ?? '',
        secondaryGuardianEmail: record.secondaryGuardianEmail ?? '',
        bloodGroup: record.bloodGroup ?? '',
        allergies: record.allergies ?? '',
        medicalConditions: record.medicalConditions ?? '',
        medications: record.medications ?? '',
        emergencyContactName: record.emergencyContactName ?? record.secondaryGuardianName ?? record.guardian,
        emergencyContactPhone: record.emergencyContactPhone ?? record.secondaryGuardianPhone ?? record.phone,
      })
    } else {
      setLookupFound(false)
      setStudentForm({ fullName: '', dateOfBirth: '', gender: 'Female', className: 'Grade 1', nationality: 'Ghanaian', address: '', guardianName: '', guardianPhone: '', guardianEmail: '', guardianRelationship: 'Parent', secondaryGuardianName: '', secondaryGuardianRelationship: 'Secondary guardian', secondaryGuardianPhone: '', secondaryGuardianEmail: '', bloodGroup: '', allergies: '', medicalConditions: '', medications: '', emergencyContactName: '', emergencyContactPhone: '' })
    }
  }

  return <div className="school-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className={`school-action-modal ${action === 'grades' || action === 'timetable' ? 'wide-action-modal' : ''}`} role="dialog" aria-modal="true">
      <div className="action-modal-header"><div><span className="action-modal-icon"><ClipboardCheck size={18}/></span><div><h2>{title}</h2><p>{action === 'student' ? 'Unique ID lookup and cross-school transfer.' : 'Complete the required information below.'}</p></div></div><button aria-label="Close" onClick={onClose}><X size={18}/></button></div>

      {action === 'student' && <div className="action-modal-body">
        <div className="lookup-row"><label>Student unique ID<input value={lookupId} onChange={(event) => { setLookupId(event.target.value); setLookupFound(false); setLookupSearched(false); setStudentForm({ fullName: '', dateOfBirth: '', gender: 'Female', className: 'Grade 1', nationality: 'Ghanaian', address: '', guardianName: '', guardianPhone: '', guardianEmail: '', guardianRelationship: 'Parent', secondaryGuardianName: '', secondaryGuardianRelationship: 'Secondary guardian', secondaryGuardianPhone: '', secondaryGuardianEmail: '', bloodGroup: '', allergies: '', medicalConditions: '', medications: '', emergencyContactName: '', emergencyContactPhone: '' }) }} placeholder="NA-2025-041" /></label><button className="school-primary" onClick={findStudentRecord}>Find record</button></div>
        {lookupFound && <div className="transfer-record"><span>Existing EduCore record found</span><strong>{studentForm.fullName}</strong><small>Outstanding balance: {lookupId.toUpperCase() === 'NA-2025-041' ? 'GH¢ 800' : money(students.find((student) => student.studentId.toUpperCase() === lookupId.trim().toUpperCase())?.balance ?? 0)} · {studentForm.className} · Previous school record available</small></div>}
        {lookupSearched && lookupId.trim() && !lookupFound && <div className="lookup-not-found"><strong>No existing EduCore record found</strong><small>The fields below are ready for a new student registration.</small></div>}
        <div className="student-form-sections"><section><h3>Student information</h3><div className="action-form-grid"><label>Full name<input value={studentForm.fullName} onChange={(event) => setStudentForm((current) => ({ ...current, fullName: event.target.value }))} placeholder="Student's full name" /></label><label>Date of birth<input type="date" value={studentForm.dateOfBirth} onChange={(event) => setStudentForm((current) => ({ ...current, dateOfBirth: event.target.value }))} /></label><label>Gender<select value={studentForm.gender} onChange={(event) => setStudentForm((current) => ({ ...current, gender: event.target.value as 'Male' | 'Female' }))}><option>Female</option><option>Male</option></select></label><label>Nationality<select value={studentForm.nationality} onChange={(event) => setStudentForm((current) => ({ ...current, nationality: event.target.value }))}><option>Ghanaian</option><option>Nigerian</option><option>Kenyan</option><option>Other</option></select></label><label>Assign class<select value={studentForm.className} onChange={(event) => setStudentForm((current) => ({ ...current, className: event.target.value }))}>{classes.map((className) => <option key={className}>{className}</option>)}</select></label><label>Home address<input value={studentForm.address} onChange={(event) => setStudentForm((current) => ({ ...current, address: event.target.value }))} placeholder="Residential address" /></label></div></section><section><h3>Primary guardian</h3><div className="action-form-grid"><label>Guardian name<input value={studentForm.guardianName} onChange={(event) => setStudentForm((current) => ({ ...current, guardianName: event.target.value }))} placeholder="Primary guardian name" /></label><label>Relationship<select value={studentForm.guardianRelationship} onChange={(event) => setStudentForm((current) => ({ ...current, guardianRelationship: event.target.value }))}><option>Parent</option><option>Mother</option><option>Father</option><option>Legal guardian</option><option>Relative</option></select></label><label>Guardian phone<input value={studentForm.guardianPhone} onChange={(event) => setStudentForm((current) => ({ ...current, guardianPhone: event.target.value }))} placeholder="+233 ..." /></label><label>Guardian email<input type="email" value={studentForm.guardianEmail} onChange={(event) => setStudentForm((current) => ({ ...current, guardianEmail: event.target.value }))} placeholder="guardian@example.com" /></label></div></section><section><h3>Secondary guardian</h3><div className="action-form-grid"><label>Secondary guardian name<input value={studentForm.secondaryGuardianName} onChange={(event) => setStudentForm((current) => ({ ...current, secondaryGuardianName: event.target.value }))} placeholder="Secondary guardian name" /></label><label>Relationship<select value={studentForm.secondaryGuardianRelationship} onChange={(event) => setStudentForm((current) => ({ ...current, secondaryGuardianRelationship: event.target.value }))}><option>Secondary guardian</option><option>Mother</option><option>Father</option><option>Legal guardian</option><option>Relative</option></select></label><label>Phone number<input value={studentForm.secondaryGuardianPhone} onChange={(event) => setStudentForm((current) => ({ ...current, secondaryGuardianPhone: event.target.value }))} placeholder="+233 ..." /></label><label>Email address<input type="email" value={studentForm.secondaryGuardianEmail} onChange={(event) => setStudentForm((current) => ({ ...current, secondaryGuardianEmail: event.target.value }))} placeholder="secondary@example.com" /></label></div></section><section><h3>Medical and emergency information</h3><div className="action-form-grid"><label>Blood group<select value={studentForm.bloodGroup} onChange={(event) => setStudentForm((current) => ({ ...current, bloodGroup: event.target.value }))}><option value="">Select blood group</option><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>AB+</option><option>AB-</option><option>O+</option><option>O-</option></select></label><label>Allergies<input value={studentForm.allergies} onChange={(event) => setStudentForm((current) => ({ ...current, allergies: event.target.value }))} placeholder="e.g. Peanuts, penicillin" /></label><label>Medical conditions<input value={studentForm.medicalConditions} onChange={(event) => setStudentForm((current) => ({ ...current, medicalConditions: event.target.value }))} placeholder="Existing conditions" /></label><label>Current medications<input value={studentForm.medications} onChange={(event) => setStudentForm((current) => ({ ...current, medications: event.target.value }))} placeholder="Medication and dosage" /></label><label>Emergency contact name<input value={studentForm.emergencyContactName} onChange={(event) => setStudentForm((current) => ({ ...current, emergencyContactName: event.target.value }))} placeholder="Emergency contact" /></label><label>Emergency contact phone<input value={studentForm.emergencyContactPhone} onChange={(event) => setStudentForm((current) => ({ ...current, emergencyContactPhone: event.target.value }))} placeholder="+233 ..." /></label></div></section></div>
      </div>}

      {action === 'grades' && <div className="action-modal-body"><div className="grade-controls"><label>Class<select value={selectedClass} onChange={(event) => setSelectedClass(event.target.value)}>{classes.map((className) => <option key={className}>{className}</option>)}</select></label><label>Subject<select value={subject} onChange={(event) => setSubject(event.target.value)}><option>Mathematics</option><option>English Language</option><option>Integrated Science</option><option>Social Studies</option></select></label><label>Assessment<select><option>Term 2</option><option>Term 1</option><option>Term 3</option></select></label></div><div className="grade-sheet-wrap"><table className="grade-sheet"><thead><tr><th>STUDENT</th><th>MID-TERM /50</th><th>END-TERM /50</th><th>OVERALL /100</th><th>GRADE</th><th>REMARK</th><th>ATTENDANCE</th></tr></thead><tbody>{gradeRows.map((row, index) => { const overall = row.mid + row.exam; const grade = overall >= 80 ? 'A1' : overall >= 70 ? 'B2' : overall >= 60 ? 'C4' : overall >= 50 ? 'D7' : 'F9'; const remark = overall >= 80 ? 'Excellent' : overall >= 70 ? 'Very good' : overall >= 60 ? 'Good' : overall >= 50 ? 'Credit' : 'Needs support'; return <tr key={row.student.id}><td><strong>{row.student.name}</strong><small>{row.student.studentId}</small></td><td><input type="number" min="0" max="50" value={row.mid} onChange={(event) => setGradeRows((current) => current.map((entry, entryIndex) => entryIndex === index ? { ...entry, mid: Math.min(50, Number(event.target.value)) } : entry))}/></td><td><input type="number" min="0" max="50" value={row.exam} onChange={(event) => setGradeRows((current) => current.map((entry, entryIndex) => entryIndex === index ? { ...entry, exam: Math.min(50, Number(event.target.value)) } : entry))}/></td><td><strong>{overall}</strong></td><td><span className="grade-pill">{grade}</span></td><td>{remark}</td><td><input type="number" min="0" max="100" value={row.attendance} onChange={(event) => setGradeRows((current) => current.map((entry, entryIndex) => entryIndex === index ? { ...entry, attendance: Math.min(100, Number(event.target.value)) } : entry))}/></td></tr>})}</tbody></table></div></div>}

      {action === 'timetable' && <div className="action-modal-body"><div className="grade-controls"><label>Class<select value={selectedClass} onChange={(event) => setSelectedClass(event.target.value)}>{classes.map((className) => <option key={className}>{className}</option>)}</select></label><label>Academic term<select><option>Term 2</option><option>Term 1</option><option>Term 3</option></select></label></div><div className="timetable-grid"><div className="timetable-head">Time</div>{['Monday','Tuesday','Wednesday','Thursday','Friday'].map((day)=><div className="timetable-head" key={day}>{day}</div>)}{['8:00','9:00','10:00','11:00','12:00','1:00'].map((time)=><><div className="time-cell" key={`${time}-time`}>{time}</div>{['English','Mathematics','Integrated Science','Social Studies','French'].map((subjectName, index)=><div className="timetable-cell" key={`${time}-${subjectName}`}><input defaultValue={time==='10:00'?'Break':time==='12:00'?'Lunch':index===0?'English':subjectName} /></div>)}</>)}</div></div>}

      {action === 'payment' && <div className="action-modal-body"><div className="lookup-row student-search-row"><label>Search child name or student ID<input value={studentSearch} onChange={(event) => { setStudentSearch(event.target.value); setLookupId(''); setLookupFound(false) }} placeholder="Type a name or student ID" /></label></div>{studentSearch.trim() && !lookupFound && (() => { const needle = studentSearch.trim().toLowerCase(); const matches = students.filter((student) => student.name.toLowerCase().includes(needle) || student.studentId.toLowerCase().includes(needle)).slice(0, 8); return matches.length ? <div className="student-search-results">{matches.map((record) => <button type="button" key={record.id} onClick={() => { setStudentSearch(record.name); setLookupId(record.studentId); setLookupFound(true) }}><span><strong>{record.name}</strong><small>{record.studentId} · {record.className}</small></span><ChevronRight size={16}/></button>)}</div> : <p className="lookup-empty">No student matches that search.</p> })()}{lookupFound && (() => { const record = students.find((student) => student.studentId.toUpperCase() === lookupId.trim().toUpperCase()); return record ? <div className="payment-profile"><div><strong>{record.name}</strong><small>{record.studentId} · {record.className}</small></div><div><span>Outstanding</span><strong>{money(record.balance)}</strong></div></div> : null })()}<div className="action-form-grid"><label>Amount<input type="number" min="1" value={paymentAmount} placeholder="Enter amount" onChange={(event) => setPaymentAmount(event.target.value === '' ? '' : Number(event.target.value))} /></label><label>Payment method<select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}><option>Cash</option><option>Mobile money</option><option>Bank transfer</option><option>Cheque</option></select></label><label>Receipt / reference<input placeholder="Optional reference" /></label><label>Payment date<input type="date" defaultValue="2026-03-12" /></label></div></div>}

      {action === 'announcement' && <div className="action-modal-body"><label className="full-label">Announcement title<input placeholder="e.g. Term 2 PTA meeting" /></label><label className="full-label">Message<textarea rows={6} placeholder="Write the announcement for your school community..." /></label><div className="audience-picker"><span>Send to</span><label><input type="checkbox" checked={audiences.students} onChange={(event) => setAudiences((current) => ({ ...current, students: event.target.checked }))}/>Students</label><label><input type="checkbox" checked={audiences.teachers} onChange={(event) => setAudiences((current) => ({ ...current, teachers: event.target.checked }))}/>Teachers</label><label><input type="checkbox" checked={audiences.parents} onChange={(event) => setAudiences((current) => ({ ...current, parents: event.target.checked }))}/>Parents</label></div><label className="file-upload"><input type="file" accept="image/*,.pdf,.doc,.docx"/><span><Plus size={16}/> Add image or document</span></label></div>}

      {action === 'staff' && <div className="action-modal-body"><div className="action-form-grid"><label>Full name<input value={staffForm.name} onChange={(event)=>setStaffForm((current)=>({...current,name:event.target.value}))} placeholder="Staff member's name" /></label><label>Staff email<input type="email" value={staffForm.email} onChange={(event)=>setStaffForm((current)=>({...current,email:event.target.value}))} placeholder="staff@northfield.edu" /></label><label>Role<select value={staffForm.role} onChange={(event)=>setStaffForm((current)=>({...current,role:event.target.value}))}><option>Teacher</option><option>School Administrator</option><option>Accounts Officer</option><option>Head of Department</option></select></label><label>Department<select value={staffForm.department} onChange={(event)=>setStaffForm((current)=>({...current,department:event.target.value}))}><option>Teaching</option><option>Administration</option><option>Finance</option><option>Technology</option></select></label><label>Phone<input value={staffForm.phone} onChange={(event)=>setStaffForm((current)=>({...current,phone:event.target.value}))} placeholder="+233 ..." /></label><label>System access<select value={staffForm.access} disabled={staffForm.active === 0} onChange={(event)=>setStaffForm((current)=>({...current,access:event.target.value}))}><option>Standard access</option><option>Academic access</option><option>Finance access</option><option>System access</option><option>Full access</option></select></label><label>Account status<select value={staffForm.active} onChange={(event)=>setStaffForm((current)=>({...current,active:Number(event.target.value)}))}><option value={1}>Active</option><option value={0}>Inactive</option></select></label></div></div>}

      {action === 'roles' && <div className="action-modal-body"><label className="full-label">Role name<input defaultValue="Grade 7 Form Teacher" /></label><div className="permission-list">{['View student records','Record attendance','Enter grades','Record payments','Publish announcements','Manage class timetable'].map((permission) => <label key={permission}><span>{permission}</span><input type="checkbox" defaultChecked={permission !== 'Record payments'}/></label>)}</div></div>}

      {(action === 'class' || action === 'assign') && <div className="action-modal-body"><div className="action-form-grid"><label>Class<select defaultValue="Grade 7">{classes.map((className) => <option key={className}>{className}</option>)}</select></label><label>Class teacher<select><option>Mr. Benjamin Mensah</option><option>Mrs. Esther Owusu</option></select></label><label>Assistant teacher<select><option>None</option><option>Mrs. Linda Darko</option></select></label><label>Class capacity<input type="number" defaultValue="30" /></label></div>{action === 'assign' && <div className="assign-list">{students.slice(0, 5).map((student) => <label key={student.id}><input type="checkbox"/><span>{student.name}</span><small>{student.studentId}</small></label>)}</div>}</div>}

      {action === 'fee-history' && <div className="action-modal-body"><div className="fee-history-list">{paymentRecords.filter((record) => record.studentId.toUpperCase() === contextId.toUpperCase()).map((record) => <div key={record.id}><span>{record.date}</span><strong>{money(record.amount)}</strong><small>{record.method}</small></div>)}{(() => { const record = students.find((student) => student.studentId.toUpperCase() === contextId.toUpperCase()); return record ? <div><span>Outstanding balance</span><strong className="balance-red">{money(record.balance)}</strong><small>{record.feeStatus}</small></div> : null })()}</div></div>}

      <div className="action-modal-footer"><button className="school-secondary" onClick={onClose}>Cancel</button><button className="school-primary" onClick={() => submit(action === 'announcement' ? 'Announcement posted successfully' : action === 'grades' ? 'Grade sheet saved successfully' : 'Changes saved successfully')}>{action === 'payment' ? 'Make payment' : action === 'staff' ? (contextId ? 'Update staff' : 'Add staff') : action === 'student' && contextId ? 'Update profile' : action === 'announcement' ? 'Post announcement' : action === 'grades' ? 'Save grade sheet' : 'Save and continue'}</button></div>
    </section>
  </div>
}
