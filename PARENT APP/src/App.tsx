import { useEffect, useState } from 'react'
import { CalendarDays, ChevronRight, CircleHelp, CreditCard, GraduationCap, LayoutDashboard, Megaphone, Menu, MessageCircle, UserRound, WalletCards, X } from 'lucide-react'

type Page = 'Overview' | 'My children' | 'Attendance' | 'Results' | 'Fees & payments' | 'Announcements' | 'Messages' | 'Profile'
type Child = { id: string; name: string; class_id: string; gender: string; nationality: string }

const API_BASE = 'http://127.0.0.1:4000'

async function parentApi(path: string, options: RequestInit = {}) {
  let token = sessionStorage.getItem('educore-parent-token')
  if (!token) {
    const login = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'parent@n.edu', password: 'ChangeMe123!' }),
    })
    if (!login.ok) throw new Error('Unable to authenticate as parent')
    token = (await login.json() as { token: string }).token
    sessionStorage.setItem('educore-parent-token', token)
  }
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options.headers } })
  if (!response.ok) throw new Error(await response.text())
  return response.json()
}

const money = (value: number) => `GH¢${value.toLocaleString()}`

export default function App() {
  const [page, setPage] = useState<Page>('Overview')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [children, setChildren] = useState<Child[]>([])
  const [attendance, setAttendance] = useState<Array<{ student_id: string; status: string; date: string }>>([])
  const [results, setResults] = useState<Array<{ student_id: string; total: number; grade: string; remark: string; status: string }>>([])
  const [fees, setFees] = useState<Array<{ student_id: string; amount: number }>>([])
  const [payments, setPayments] = useState<Array<{ student_id: string; amount: number; method: string; status: string }>>([])
  const [notices, setNotices] = useState<Array<{ id: string; title: string; message: string; channel: string }>>([])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      parentApi('/api/parent/children'),
      parentApi('/api/attendance'),
      parentApi('/api/results'),
      parentApi('/api/fees'),
      parentApi('/api/payments'),
      parentApi('/api/notifications'),
    ]).then(([childrenData, attendanceData, resultsData, feesData, paymentsData, noticesData]) => {
      if (cancelled) return
      setChildren(childrenData)
      setAttendance(attendanceData)
      setResults(resultsData)
      setFees(feesData)
      setPayments(paymentsData)
      setNotices(noticesData)
    }).catch(() => {})
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let lastRevision = -1
    const reconcile = async () => {
      try {
        const revision = await parentApi('/api/sync/revision') as { revision: number }
        if (revision.revision === lastRevision) return
        lastRevision = revision.revision
        const [childrenData, attendanceData, resultsData, feesData, paymentsData, noticesData] = await Promise.all([
          parentApi('/api/parent/children'), parentApi('/api/attendance'), parentApi('/api/results'), parentApi('/api/fees'), parentApi('/api/payments'), parentApi('/api/notifications'),
        ])
        setChildren(childrenData)
        setAttendance(attendanceData)
        setResults(resultsData)
        setFees(feesData)
        setPayments(paymentsData)
        setNotices(noticesData)
      } catch {}
    }
    void reconcile()
    const timer = window.setInterval(reconcile, 10000)
    return () => window.clearInterval(timer)
  }, [])

  const navigation: Array<[Page, typeof LayoutDashboard]> = [
    ['Overview', LayoutDashboard], ['My children', GraduationCap], ['Attendance', CalendarDays],
    ['Results', GraduationCap], ['Fees & payments', WalletCards], ['Announcements', Megaphone],
    ['Messages', MessageCircle], ['Profile', UserRound],
  ]

  const child = children[0]
  const childAttendance = attendance.filter((row) => row.student_id === child?.id)
  const present = childAttendance.filter((row) => row.status === 'Present').length
  const attendanceRate = childAttendance.length ? Math.round((present / childAttendance.length) * 100) : 96
  const childResults = results.filter((row) => row.student_id === child?.id && row.status === 'Published')
  const average = childResults.length ? Math.round(childResults.reduce((sum, row) => sum + row.total, 0) / childResults.length) : 84
  const fee = fees.find((row) => row.student_id === child?.id)
  const paid = payments.filter((row) => row.student_id === child?.id && row.status === 'Paid').reduce((sum, row) => sum + row.amount, 0)
  const balance = Math.max(0, (fee?.amount ?? 4000) - paid)

  return <div className="parent-app">
    <aside className={mobileOpen ? 'parent-sidebar open' : 'parent-sidebar'}>
      <div className="parent-brand"><div><GraduationCap size={24}/></div><strong>SCOLVIX<small>Parent Portal</small></strong></div>
      <button className="parent-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={18}/></button>
      <nav>{navigation.map(([label, Icon]) => <button key={label} className={page === label ? 'active' : ''} onClick={() => { setPage(label); setMobileOpen(false) }}><Icon size={18}/><span>{label}</span></button>)}</nav>
      <div className="parent-sidebar-footer"><button><CircleHelp size={17}/> Support</button></div>
    </aside>
    {mobileOpen && <button className="parent-overlay" aria-label="Close navigation" onClick={() => setMobileOpen(false)}/>}
    <main>
      <header className="parent-topbar"><button className="parent-menu" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={20}/></button><div><strong>Northfield Academy</strong><small>Parent workspace</small></div><button className="parent-user"><span>RA</span><div><strong>Rose Amankwah</strong><small>Guardian</small></div></button></header>
      <div className="parent-content">
        {page === 'Overview' && <Overview child={child} attendanceRate={attendanceRate} average={average} balance={balance} notices={notices} navigate={setPage}/>} 
        {page === 'My children' && <Children children={children}/>} 
        {page === 'Attendance' && <AttendanceView attendance={childAttendance}/>} 
        {page === 'Results' && <ResultsView results={childResults}/>} 
        {page === 'Fees & payments' && <FeesView balance={balance} paid={paid} payments={payments.filter((row) => row.student_id === child?.id)}/>} 
        {page === 'Announcements' && <AnnouncementsView notices={notices}/>} 
        {page === 'Messages' && <MessagesView/>} 
        {page === 'Profile' && <ProfileView/>}
      </div>
    </main>
  </div>
}

function Heading({title,subtitle}:{title:string;subtitle:string}){return <div className="parent-heading"><div><span>NORTHFIELD ACADEMY / 2025–2026</span><h1>{title}</h1><p>{subtitle}</p></div></div>}

function Overview({child,attendanceRate,average,balance,notices,navigate}:{child?:Child;attendanceRate:number;average:number;balance:number;notices:Array<{title:string;message:string}>;navigate:(page:Page)=>void}){return <><Heading title="Good morning, Mrs. Amankwah" subtitle="Here is a live overview of Abena's school activity."/><section className="parent-metrics"><Metric label="Average score" value={`${average}%`} detail="Published results" tone="blue"/><Metric label="Attendance" value={`${attendanceRate}%`} detail="Live attendance" tone="green"/><Metric label="Fee balance" value={money(balance)} detail="Term 2" tone="amber"/><Metric label="Latest grade" value={average >= 80 ? 'A1' : 'B2'} detail="Overall position" tone="violet"/></section><section className="parent-grid"><article className="parent-panel"><div className="parent-panel-head"><div><h2>My child</h2><p>Linked student account</p></div></div><div className="child-card"><div className="child-avatar">{child?.name.split(' ').map((part)=>part[0]).join('').slice(0,2) ?? 'AA'}</div><div><h3>{child?.name ?? 'Abena Amankwah'}</h3><p>{child?.class_id?.replace('CLS-G','Grade ').replace('CLS-KG','KG ') ?? 'Grade 7'} · {child?.id ?? 'NA-2025-041'}</p><span>Active student</span></div><button onClick={()=>navigate('My children')}><ChevronRight size={17}/></button></div></article><article className="parent-panel"><div className="parent-panel-head"><div><h2>Latest announcement</h2><p>School and administration</p></div><button onClick={()=>navigate('Announcements')}>View all</button></div><div className="announcement-card"><Megaphone size={18}/><div><strong>{notices[0]?.title ?? 'PTA meeting this Friday'}</strong><p>{notices[0]?.message ?? 'Parents and guardians are invited to the Term 2 stakeholder meeting.'}</p></div></div></article></section><section className="parent-actions"><button onClick={()=>navigate('Results')}><GraduationCap size={19}/><span>View report card</span></button><button onClick={()=>navigate('Attendance')}><CalendarDays size={19}/><span>Check attendance</span></button><button onClick={()=>navigate('Fees & payments')}><CreditCard size={19}/><span>Review fees</span></button><button onClick={()=>navigate('Messages')}><MessageCircle size={19}/><span>Message teacher</span></button></section></>}

function Metric({label,value,detail,tone}:{label:string;value:string;detail:string;tone:string}){return <article className="parent-metric"><span className={tone}/><div><small>{label}</small><strong>{value}</strong><p>{detail}</p></div></article>}
function Children({children}:{children:Child[]}){return <><Heading title="My children" subtitle="Linked student accounts managed by this guardian."/><section className="parent-grid">{children.length ? children.map((child)=><article className="parent-panel child-detail" key={child.id}><div className="child-avatar">{child.name.split(' ').map((part)=>part[0]).join('').slice(0,2)}</div><div><h2>{child.name}</h2><p>{child.id}</p><span>{child.class_id.replace('CLS-G','Grade ').replace('CLS-KG','KG ')}</span></div></article>) : <article className="parent-panel empty-state"><h2>No linked child found</h2><p>The guardian phone or email must match the student guardian record.</p></article>}</section></>}
function AttendanceView({attendance}:{attendance:Array<{date:string;status:string}>}){return <><Heading title="Attendance" subtitle="Daily attendance records for the selected child."/><section className="parent-panel"><table><thead><tr><th>Date</th><th>Status</th></tr></thead><tbody>{attendance.length ? attendance.map((row,index)=><tr key={`${row.date}-${index}`}><td>{row.date}</td><td><span className={`status-${row.status.toLowerCase()}`}>{row.status}</span></td></tr>) : <tr><td colSpan={2}>No attendance records yet.</td></tr>}</tbody></table></section></>}
function ResultsView({results}:{results:Array<{total:number;grade:string;remark:string}>}){return <><Heading title="Results" subtitle="Published report results awaiting the next term."/><section className="parent-panel"><table><thead><tr><th>Subject</th><th>Score</th><th>Grade</th><th>Remark</th></tr></thead><tbody>{results.length ? results.map((row,index)=><tr key={index}><td>Published subject</td><td>{row.total}%</td><td>{row.grade}</td><td>{row.remark}</td></tr>) : <tr><td colSpan={4}>No published results yet.</td></tr>}</tbody></table></section></>}
function FeesView({balance,paid,payments}:{balance:number;paid:number;payments:Array<{amount:number;method:string;status:string}>}){return <><Heading title="Fees & payments" subtitle="Track balance, payment history and outstanding items."/><section className="parent-metrics"><Metric label="Outstanding" value={money(balance)} detail="Due 31 March" tone="amber"/><Metric label="Paid" value={money(paid)} detail="Recorded payments" tone="green"/></section><section className="parent-panel"><table><thead><tr><th>Payment</th><th>Method</th><th>Status</th></tr></thead><tbody>{payments.length ? payments.map((row,index)=><tr key={index}><td>{money(row.amount)}</td><td>{row.method}</td><td>{row.status}</td></tr>) : <tr><td colSpan={3}>No payments recorded.</td></tr>}</tbody></table></section></>}
function AnnouncementsView({notices}:{notices:Array<{title:string;message:string;channel:string}>}){return <><Heading title="Announcements" subtitle="Messages from the school administration."/><section className="announcement-list">{notices.length ? notices.map((notice,index)=><article className="parent-panel" key={`${notice.title}-${index}`}><Megaphone size={18}/><div><h2>{notice.title}</h2><p>{notice.message}</p><small>{notice.channel}</small></div></article>) : <article className="parent-panel"><h2>No announcements yet</h2></article>}</section></>}
function MessagesView(){return <><Heading title="Messages" subtitle="Authorized communication with teachers and guardians."/><section className="parent-panel message-composer"><label>Teacher<select><option>Mr. Benjamin Mensah</option><option>Academic office</option></select></label><label>Message<textarea rows={6} placeholder="Write a message..."/></label><button>Send message</button></section></>}
function ProfileView(){return <><Heading title="My profile" subtitle="Guardian account and linked contact details."/><section className="parent-grid"><article className="parent-panel profile-card"><div className="parent-profile-avatar">RA</div><h2>Rose Amankwah</h2><p>Parent / Guardian</p></article><article className="parent-panel profile-details"><h2>Contact information</h2><dl><div><dt>Email</dt><dd>parent@n.edu</dd></div><div><dt>Phone</dt><dd>+233 24 448 9210</dd></div><div><dt>Relationship</dt><dd>Primary guardian</dd></div></dl></article></section></>}
