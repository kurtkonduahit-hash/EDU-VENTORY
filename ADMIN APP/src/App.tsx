import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Boxes,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  MapPin,
  Menu,
  MoreHorizontal,
  Package,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

type StockStatus = 'In stock' | 'Low stock' | 'Out of stock'
type Condition = 'Excellent' | 'Good' | 'Needs repair' | 'Retired'
type Page = 'Dashboard' | 'Inventory' | 'Categories' | 'Locations' | 'Reports'

type InventoryItem = {
  id: string
  name: string
  category: string
  sku: string
  location: string
  quantity: number
  minimum: number
  condition: Condition
  value: number
  updated: string
}

type ActivityItem = {
  id: string
  kind: 'received' | 'issued' | 'updated'
  text: string
  detail: string
  time: string
}

const seedItems: InventoryItem[] = [
  { id: '1', name: 'Chromebook 14″', category: 'Technology', sku: 'TEC-1042', location: 'ICT Lab 1', quantity: 48, minimum: 10, condition: 'Good', value: 320, updated: 'Today, 9:42 AM' },
  { id: '2', name: 'A4 Exercise Books', category: 'Classroom supplies', sku: 'SUP-2081', location: 'Store Room A', quantity: 18, minimum: 25, condition: 'Excellent', value: 1.8, updated: 'Today, 9:18 AM' },
  { id: '3', name: 'Adjustable Student Desk', category: 'Furniture', sku: 'FUR-3019', location: 'Block B · Room 12', quantity: 32, minimum: 8, condition: 'Good', value: 95, updated: 'Yesterday' },
  { id: '4', name: 'Chemistry Safety Goggles', category: 'Science equipment', sku: 'SCI-4077', location: 'Science Lab 2', quantity: 6, minimum: 12, condition: 'Good', value: 8.5, updated: 'Yesterday' },
  { id: '5', name: 'Basketball, size 7', category: 'Sports & PE', sku: 'SPT-5013', location: 'Sports Store', quantity: 24, minimum: 10, condition: 'Excellent', value: 22, updated: 'Jun 12, 2025' },
  { id: '6', name: 'Epson Projector', category: 'Technology', sku: 'TEC-1068', location: 'Block A · Room 04', quantity: 1, minimum: 4, condition: 'Needs repair', value: 480, updated: 'Jun 12, 2025' },
  { id: '7', name: 'Whiteboard Marker Set', category: 'Classroom supplies', sku: 'SUP-2096', location: 'Store Room A', quantity: 0, minimum: 15, condition: 'Excellent', value: 6, updated: 'Jun 11, 2025' },
  { id: '8', name: 'Microscope, student', category: 'Science equipment', sku: 'SCI-4105', location: 'Science Lab 1', quantity: 14, minimum: 6, condition: 'Good', value: 165, updated: 'Jun 10, 2025' },
  { id: '9', name: 'Library Reading Chair', category: 'Furniture', sku: 'FUR-3055', location: 'Library', quantity: 12, minimum: 4, condition: 'Needs repair', value: 140, updated: 'Jun 09, 2025' },
  { id: '10', name: 'Soccer Ball, size 5', category: 'Sports & PE', sku: 'SPT-5032', location: 'Sports Store', quantity: 16, minimum: 8, condition: 'Good', value: 18, updated: 'Jun 08, 2025' },
]

const initialActivity: ActivityItem[] = [
  { id: 'a1', kind: 'received', text: 'New Chromebooks received', detail: 'ICT Lab 1 · +12 units', time: '18 min ago' },
  { id: 'a2', kind: 'issued', text: 'Exercise books issued', detail: 'Form 2 East · −30 units', time: '1 hr ago' },
  { id: 'a3', kind: 'updated', text: 'Projector flagged for repair', detail: 'Block A · Room 04', time: 'Yesterday' },
  { id: 'a4', kind: 'received', text: 'Sports equipment checked in', detail: 'Sports Store · +8 units', time: 'Yesterday' },
]

const categories = ['Technology', 'Classroom supplies', 'Furniture', 'Science equipment', 'Sports & PE']
const locations = ['ICT Lab 1', 'Store Room A', 'Block B · Room 12', 'Science Lab 2', 'Sports Store', 'Block A · Room 04', 'Science Lab 1', 'Library']
const trendData = [
  { month: 'Jan', received: 120, issued: 84 },
  { month: 'Feb', received: 156, issued: 102 },
  { month: 'Mar', received: 138, issued: 121 },
  { month: 'Apr', received: 212, issued: 144 },
  { month: 'May', received: 176, issued: 158 },
  { month: 'Jun', received: 246, issued: 184 },
]
const chartColors = ['#2877e8', '#42b983', '#f4a62a', '#8e73d6', '#e8795b']

function readItems(): InventoryItem[] {
  try {
    const saved = localStorage.getItem('educore-inventory-items')
    return saved ? JSON.parse(saved) as InventoryItem[] : seedItems
  } catch {
    return seedItems
  }
}

function statusFor(item: InventoryItem): StockStatus {
  if (item.quantity <= 0) return 'Out of stock'
  if (item.quantity <= item.minimum) return 'Low stock'
  return 'In stock'
}

function money(value: number) {
  return new Intl.NumberFormat('en-GH', { style: 'currency', currency: 'GHS', maximumFractionDigits: 0 }).format(value)
}

function App() {
  const [items, setItems] = useState<InventoryItem[]>(readItems)
  const [activity, setActivity] = useState<ActivityItem[]>(() => {
    try {
      const saved = localStorage.getItem('educore-inventory-activity')
      return saved ? JSON.parse(saved) as ActivityItem[] : initialActivity
    } catch {
      return initialActivity
    }
  })
  const [page, setPage] = useState<Page>('Dashboard')
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All categories')
  const [statusFilter, setStatusFilter] = useState('All status')
  const [locationFilter, setLocationFilter] = useState('All locations')
  const [modalItem, setModalItem] = useState<InventoryItem | null | undefined>(undefined)
  const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null)
  const [adjustAmount, setAdjustAmount] = useState('1')
  const [adjustMode, setAdjustMode] = useState<'Add stock' | 'Issue stock'>('Add stock')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    localStorage.setItem('educore-inventory-items', JSON.stringify(items))
  }, [items])

  useEffect(() => {
    localStorage.setItem('educore-inventory-activity', JSON.stringify(activity))
  }, [activity])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 2800)
    return () => window.clearTimeout(timer)
  }, [notice])

  const filteredItems = useMemo(() => items.filter((item) => {
    const needle = query.trim().toLowerCase()
    const matchesQuery = !needle || [item.name, item.sku, item.category, item.location].some((value) => value.toLowerCase().includes(needle))
    const matchesCategory = categoryFilter === 'All categories' || item.category === categoryFilter
    const matchesStatus = statusFilter === 'All status' || statusFor(item) === statusFilter || (statusFilter === 'Needs attention' && statusFor(item) !== 'In stock')
    const matchesLocation = locationFilter === 'All locations' || item.location === locationFilter
    return matchesQuery && matchesCategory && matchesStatus && matchesLocation
  }), [items, query, categoryFilter, statusFilter, locationFilter])

  const totalUnits = items.reduce((total, item) => total + item.quantity, 0)
  const totalValue = items.reduce((total, item) => total + item.quantity * item.value, 0)
  const lowStockItems = items.filter((item) => statusFor(item) !== 'In stock')
  const assetCount = items.filter((item) => item.category === 'Technology' || item.category === 'Furniture').reduce((total, item) => total + item.quantity, 0)
  const categoryData = categories.map((name) => ({ name, value: items.filter((item) => item.category === name).reduce((total, item) => total + item.quantity, 0) })).filter((item) => item.value > 0)

  function pushActivity(kind: ActivityItem['kind'], text: string, detail: string) {
    const entry: ActivityItem = { id: crypto.randomUUID(), kind, text, detail, time: 'Just now' }
    setActivity((current) => [entry, ...current].slice(0, 8))
  }

  function saveItem(nextItem: InventoryItem) {
    const exists = items.some((item) => item.id === nextItem.id)
    setItems((current) => exists ? current.map((item) => item.id === nextItem.id ? nextItem : item) : [nextItem, ...current])
    pushActivity(exists ? 'updated' : 'received', exists ? `${nextItem.name} details updated` : `${nextItem.name} added to inventory`, `${nextItem.location} · ${nextItem.quantity} units`)
    setModalItem(undefined)
    setNotice(exists ? 'Item details saved' : 'Item added to inventory')
  }

  function deleteItem(item: InventoryItem) {
    if (!window.confirm(`Remove ${item.name} from the inventory?`)) return
    setItems((current) => current.filter((entry) => entry.id !== item.id))
    pushActivity('updated', `${item.name} removed`, item.location)
    setNotice('Item removed')
  }

  function applyAdjustment() {
    if (!adjustItem) return
    const amount = Math.floor(Number(adjustAmount))
    if (!Number.isFinite(amount) || amount < 1) {
      setNotice('Enter a quantity greater than zero')
      return
    }
    const nextQuantity = adjustMode === 'Add stock' ? adjustItem.quantity + amount : adjustItem.quantity - amount
    if (nextQuantity < 0) {
      setNotice('Issue quantity cannot exceed available stock')
      return
    }
    setItems((current) => current.map((item) => item.id === adjustItem.id ? { ...item, quantity: nextQuantity, updated: 'Just now' } : item))
    pushActivity(adjustMode === 'Add stock' ? 'received' : 'issued', `${adjustItem.name} ${adjustMode === 'Add stock' ? 'received' : 'issued'}`, `${adjustItem.location} · ${adjustMode === 'Add stock' ? '+' : '−'}${amount} units`)
    setAdjustItem(null)
    setAdjustAmount('1')
    setNotice('Stock updated successfully')
  }

  function exportCsv() {
    const header = ['Item', 'SKU', 'Category', 'Location', 'Quantity', 'Minimum stock', 'Status', 'Condition', 'Unit value']
    const rows = filteredItems.map((item) => [item.name, item.sku, item.category, item.location, item.quantity, item.minimum, statusFor(item), item.condition, item.value])
    const csv = [header, ...rows].map((row) => row.map((field) => `"${String(field).replaceAll('"', '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'educore-inventory.csv'
    link.click()
    URL.revokeObjectURL(url)
    setNotice('Inventory report downloaded')
  }

  function navigate(nextPage: Page) {
    setPage(nextPage)
    setMobileMenuOpen(false)
    if (nextPage === 'Categories') setCategoryFilter('All categories')
    if (nextPage === 'Locations') setLocationFilter('All locations')
  }

  const sidebar = (
    <>
      <div className="brand">
        <div className="brand-mark"><BookOpen size={25} strokeWidth={2.2} /><span /></div>
        <div><strong>EDUCORE</strong><small>School Operations</small></div>
      </div>
      <div className="nav-caption">WORKSPACE</div>
      <nav className="side-nav" aria-label="Main navigation">
        {([
          ['Dashboard', LayoutDashboard], ['Inventory', Boxes], ['Categories', Tag], ['Locations', MapPin], ['Reports', ClipboardList],
        ] as const).map(([label, Icon]) => (
          <button key={label} className={`nav-link ${page === label ? 'active' : ''}`} onClick={() => navigate(label)}>
            <Icon size={18} /><span>{label}</span>{label === 'Inventory' && <span className="nav-count">{items.length}</span>}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="school-switcher"><div className="school-icon"><GraduationCap size={22} /></div><div><small>School campus</small><strong>Northfield Academy</strong></div><ChevronDown size={16} /></div>
        <button className="support-link" onClick={() => setNotice('Contact your school administrator for support')}><CircleHelp size={17} /><span>Need help?</span><ChevronRight size={15} /></button>
        <div className="sidebar-footer"><span className="online-dot" /> Inventory synced locally</div>
      </div>
    </>
  )

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenuOpen ? 'sidebar-open' : ''}`}>
        {sidebar}
        <button className="mobile-close icon-button" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)}><X size={20} /></button>
      </aside>
      {mobileMenuOpen && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button className="menu-button icon-button" aria-label="Open navigation" onClick={() => setMobileMenuOpen(true)}><Menu size={21} /></button>
          <div className="global-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search inventory, SKU, or location..." aria-label="Search inventory" /><kbd>⌘ K</kbd></div>
          <div className="topbar-spacer" />
          <button className="icon-button notification-button" aria-label="Notifications" onClick={() => { navigate('Inventory'); setStatusFilter('Needs attention') }}><Bell size={19} /><i>{lowStockItems.length}</i></button>
          <div className="profile"><div className="avatar">JM</div><div className="profile-text"><strong>Jordan Mensah</strong><small>Inventory manager</small></div><ChevronDown size={16} /></div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div className="heading-title"><div className="eyebrow"><span /> NORTHFIELD ACADEMY <span className="eyebrow-divider">/</span> 2025–2026</div><h1>{page}</h1><p>{page === 'Dashboard' ? 'A clear view of the things that keep learning moving.' : page === 'Inventory' ? 'Track, update, and find every item across your school.' : page === 'Categories' ? 'Browse stock by the way your school uses it.' : page === 'Locations' ? 'See what is stored in each room and campus space.' : 'Understand stock movement and school asset value.'}</p></div>
            <div className="heading-actions"><button className="term-select"><BookOpen size={16} /><span>Academic year 2025 / 26</span><ChevronDown size={15} /></button><button className="primary-button" onClick={() => setModalItem(null)}><Plus size={17} /> Add item</button></div>
          </div>

          {page === 'Dashboard' && <>
            <section className="metric-grid" aria-label="Inventory summary">
              <MetricCard icon={<Boxes size={21} />} tone="blue" label="Total units in stock" value={totalUnits.toLocaleString()} change="Across all school stores" changeType="neutral" />
              <MetricCard icon={<ShieldCheck size={21} />} tone="green" label="Tracked assets" value={assetCount.toLocaleString()} change="Technology & furniture" changeType="neutral" />
              <MetricCard icon={<TrendingDown size={21} />} tone="orange" label="Need attention" value={lowStockItems.length.toString().padStart(2, '0')} change={`${items.filter((item) => statusFor(item) === 'Out of stock').length} out of stock`} changeType="warning" />
              <MetricCard icon={<Building2 size={21} />} tone="violet" label="Inventory value" value={money(totalValue)} change="Estimated replacement value" changeType="neutral" />
            </section>

            <section className="dashboard-grid">
              <div className="panel movement-panel">
                <div className="panel-heading"><div><h2>Stock movement</h2><p>Items received and issued this year</p></div><button className="quiet-select" onClick={() => navigate('Reports')}>This year <ChevronDown size={14} /></button></div>
                <div className="chart-legend"><span><i className="legend-dot received-dot" /> Received</span><span><i className="legend-dot issued-dot" /> Issued</span></div>
                <div className="movement-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trendData} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}><defs><linearGradient id="receivedFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2877e8" stopOpacity={0.17} /><stop offset="95%" stopColor="#2877e8" stopOpacity={0} /></linearGradient><linearGradient id="issuedFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#43b983" stopOpacity={0.13} /><stop offset="95%" stopColor="#43b983" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#e9eef6" vertical={false} /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#8a97aa', fontSize: 11 }} dy={8} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#8a97aa', fontSize: 11 }} /><Tooltip contentStyle={{ border: '1px solid #e6ebf2', borderRadius: 8, boxShadow: '0 8px 24px #172a4614' }} /><Area type="monotone" dataKey="received" name="Received" stroke="#2877e8" strokeWidth={2.5} fill="url(#receivedFill)" /><Area type="monotone" dataKey="issued" name="Issued" stroke="#43b983" strokeWidth={2.5} fill="url(#issuedFill)" /></AreaChart></ResponsiveContainer></div>
              </div>
              <div className="panel category-panel">
                <div className="panel-heading"><div><h2>By category</h2><p>Current units across your school</p></div><button className="icon-button small-icon" aria-label="View categories" onClick={() => navigate('Categories')}><ArrowUpRight size={17} /></button></div>
                <div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryData} dataKey="value" nameKey="name" innerRadius="66%" outerRadius="88%" paddingAngle={3} stroke="none">{categoryData.map((entry) => <Cell key={entry.name} fill={chartColors[categories.indexOf(entry.name)]} />)}</Pie><Tooltip formatter={(value) => [`${value} units`, 'In stock']} contentStyle={{ border: '1px solid #e6ebf2', borderRadius: 8 }} /></PieChart></ResponsiveContainer><div className="donut-center"><strong>{totalUnits.toLocaleString()}</strong><small>total units</small></div></div>
                <div className="category-legend">{categoryData.slice(0, 4).map((entry) => <div key={entry.name}><span><i style={{ backgroundColor: chartColors[categories.indexOf(entry.name)] }} />{entry.name}</span><strong>{entry.value}</strong></div>)}</div>
              </div>
              <div className="panel activity-panel">
                <div className="panel-heading"><div><h2>Recent activity</h2><p>Latest updates from your team</p></div><button className="text-button" onClick={() => navigate('Reports')}>View all <ArrowUpRight size={15} /></button></div>
                <ActivityFeed activity={activity.slice(0, 4)} />
              </div>
            </section>

            <section className="dashboard-bottom">
              <div className="panel attention-panel"><div className="panel-heading"><div><div className="heading-inline"><h2>Needs attention</h2><span className="alert-count">{lowStockItems.length}</span></div><p>Reorder or review these items soon</p></div><button className="text-button" onClick={() => { navigate('Inventory'); setStatusFilter('Needs attention') }}>View inventory <ArrowUpRight size={15} /></button></div>
                <div className="attention-list">{lowStockItems.slice(0, 4).map((item) => <div className="attention-row" key={item.id}><div className="item-initial">{item.name.charAt(0)}</div><div className="attention-name"><strong>{item.name}</strong><small>{item.location}</small></div><div className="stock-meter"><div><span style={{ width: `${Math.min(100, item.quantity / Math.max(item.minimum, 1) * 100)}%` }} /></div><small>{item.quantity} / {item.minimum} min</small></div><StatusBadge status={statusFor(item)} /></div>)}</div>
              </div>
              <div className="panel quick-panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Common inventory tasks</p></div><Sparkles size={17} className="sparkle-icon" /></div><div className="quick-actions"><button onClick={() => setModalItem(null)}><span className="quick-icon blue-soft"><Plus size={19} /></span><strong>Add item</strong></button><button onClick={() => { setAdjustItem(items[0] ?? null); setAdjustMode('Add stock') }}><span className="quick-icon green-soft"><ArrowDownToLine size={18} /></span><strong>Receive stock</strong></button><button onClick={exportCsv}><span className="quick-icon amber-soft"><ArrowLeftRight size={18} /></span><strong>Export report</strong></button></div></div>
            </section>
          </>}

          {page === 'Inventory' && <InventoryView items={filteredItems} total={items.length} query={query} categoryFilter={categoryFilter} statusFilter={statusFilter} locationFilter={locationFilter} onCategoryChange={setCategoryFilter} onStatusChange={setStatusFilter} onLocationChange={setLocationFilter} onReset={() => { setQuery(''); setCategoryFilter('All categories'); setStatusFilter('All status'); setLocationFilter('All locations') }} onEdit={setModalItem} onAdjust={(item) => { setAdjustItem(item); setAdjustMode('Issue stock') }} onDelete={deleteItem} onExport={exportCsv} onAdd={() => setModalItem(null)} />}
          {page === 'Categories' && <BrowseView mode="category" items={items} onChoose={(name) => { setCategoryFilter(name); setPage('Inventory') }} />}
          {page === 'Locations' && <BrowseView mode="location" items={items} onChoose={(name) => { setLocationFilter(name); setPage('Inventory') }} />}
          {page === 'Reports' && <ReportsView items={items} activity={activity} categoryData={categoryData} totalUnits={totalUnits} totalValue={totalValue} onExport={exportCsv} />}
          <footer className="page-footer"><span>EDUCORE Inventory <i /> Northfield Academy</span><span>Last synced just now <Check size={13} /></span></footer>
        </div>
      </main>

      {modalItem !== undefined && <ItemModal item={modalItem} onClose={() => setModalItem(undefined)} onSave={saveItem} />}
      {adjustItem && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setAdjustItem(null) }}><section className="modal adjust-modal" role="dialog" aria-modal="true" aria-labelledby="adjust-title"><div className="modal-header"><div><span className="modal-icon green-soft"><ArrowLeftRight size={19} /></span><div><h2 id="adjust-title">Adjust stock</h2><p>{adjustItem.name} · {adjustItem.quantity} currently available</p></div></div><button className="icon-button" aria-label="Close" onClick={() => setAdjustItem(null)}><X size={19} /></button></div><div className="modal-body"><label>Inventory item<select value={adjustItem.id} onChange={(event) => { const selected = items.find((item) => item.id === event.target.value); if (selected) setAdjustItem(selected) }}>{items.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.location}</option>)}</select></label><label>Adjustment type<div className="segmented-control"><button className={adjustMode === 'Add stock' ? 'selected' : ''} onClick={() => setAdjustMode('Add stock')}><ArrowDownToLine size={15} /> Receive stock</button><button className={adjustMode === 'Issue stock' ? 'selected' : ''} onClick={() => setAdjustMode('Issue stock')}><ArrowUpRight size={15} /> Issue stock</button></div></label><label>Quantity<input type="number" min="1" step="1" value={adjustAmount} onChange={(event) => setAdjustAmount(event.target.value)} autoFocus /></label><label>Location<input value={adjustItem.location} readOnly /></label></div><div className="modal-footer"><button className="secondary-button" onClick={() => setAdjustItem(null)}>Cancel</button><button className="primary-button" onClick={applyAdjustment}>Update stock</button></div></section></div>}
      {notice && <div className="toast" role="status"><span><Check size={15} /></span>{notice}<button aria-label="Dismiss message" onClick={() => setNotice('')}><X size={14} /></button></div>}
    </div>
  )
}

function MetricCard({ icon, tone, label, value, change, changeType }: { icon: React.ReactNode; tone: string; label: string; value: string; change: string; changeType: 'neutral' | 'warning' }) {
  return <article className="metric-card"><div className={`metric-icon ${tone}`}>{icon}</div><div className="metric-copy"><span>{label}</span><strong>{value}</strong><small className={changeType === 'warning' ? 'warning-copy' : ''}>{changeType === 'warning' ? <TrendingDown size={13} /> : <TrendingUp size={13} />}{change}</small></div><button className="metric-more icon-button" aria-label={`More about ${label}`}><MoreHorizontal size={17} /></button></article>
}

function StatusBadge({ status }: { status: StockStatus }) {
  return <span className={`status-badge ${status.toLowerCase().replaceAll(' ', '-')}`}><i />{status}</span>
}

function ConditionBadge({ condition }: { condition: Condition }) {
  return <span className={`condition-badge ${condition.toLowerCase().replaceAll(' ', '-')}`}><i />{condition}</span>
}

function ActivityFeed({ activity }: { activity: ActivityItem[] }) {
  const iconFor = (kind: ActivityItem['kind']) => kind === 'received' ? <ArrowDownToLine size={16} /> : kind === 'issued' ? <ArrowUpRight size={16} /> : <Settings2 size={16} />
  return <div className="activity-list">{activity.map((entry) => <div className="activity-row" key={entry.id}><span className={`activity-icon ${entry.kind}`}>{iconFor(entry.kind)}</span><div className="activity-copy"><strong>{entry.text}</strong><small>{entry.detail}</small></div><time>{entry.time}</time></div>)}</div>
}

function InventoryView({ items, total, query, categoryFilter, statusFilter, locationFilter, onCategoryChange, onStatusChange, onLocationChange, onReset, onEdit, onAdjust, onDelete, onExport, onAdd }: {
  items: InventoryItem[]; total: number; query: string; categoryFilter: string; statusFilter: string; locationFilter: string;
  onCategoryChange: (value: string) => void; onStatusChange: (value: string) => void; onLocationChange: (value: string) => void; onReset: () => void;
  onEdit: (item: InventoryItem) => void; onAdjust: (item: InventoryItem) => void; onDelete: (item: InventoryItem) => void; onExport: () => void; onAdd: () => void
}) {
  const hasFilters = Boolean(query || categoryFilter !== 'All categories' || statusFilter !== 'All status' || locationFilter !== 'All locations')
  return <section className="panel inventory-panel"><div className="inventory-toolbar"><div className="inventory-count"><strong>{items.length} items</strong><span>of {total} in your school inventory</span></div><div className="table-actions"><button className="secondary-button" onClick={onExport}><ArrowDownToLine size={16} /> Export</button><button className="primary-button" onClick={onAdd}><Plus size={16} /> Add item</button></div></div>
    <div className="filter-bar"><div className="filter-heading"><SlidersHorizontal size={15} /> Filters</div><select aria-label="Filter by category" value={categoryFilter} onChange={(event) => onCategoryChange(event.target.value)}><option>All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}</select><select aria-label="Filter by stock status" value={statusFilter} onChange={(event) => onStatusChange(event.target.value)}><option>All status</option><option>Needs attention</option><option>In stock</option><option>Low stock</option><option>Out of stock</option></select><select aria-label="Filter by location" value={locationFilter} onChange={(event) => onLocationChange(event.target.value)}><option>All locations</option>{[...new Set(locations)].map((location) => <option key={location}>{location}</option>)}</select>{hasFilters && <button className="clear-filters" onClick={onReset}>Clear all <X size={13} /></button>}</div>
    <div className="table-wrap"><table><thead><tr><th>ITEM</th><th>CATEGORY</th><th>LOCATION</th><th>QUANTITY</th><th>CONDITION</th><th>STATUS</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><div className="table-item"><div className={`product-icon ${item.category === 'Technology' ? 'technology' : item.category === 'Furniture' ? 'furniture' : item.category === 'Science equipment' ? 'science' : item.category === 'Sports & PE' ? 'sports' : 'supplies'}`}>{item.category === 'Technology' ? <Package size={17} /> : item.category === 'Furniture' ? <Building2 size={17} /> : item.category === 'Science equipment' ? <Activity size={17} /> : item.category === 'Sports & PE' ? <Sparkles size={17} /> : <BookOpen size={17} />}</div><div><strong>{item.name}</strong><small>{item.sku}</small></div></div></td><td><span className="category-label">{item.category}</span></td><td><span className="location-label"><MapPin size={13} />{item.location}</span></td><td><div className="quantity-cell"><strong>{item.quantity}</strong><span>units</span></div></td><td><ConditionBadge condition={item.condition} /></td><td><StatusBadge status={statusFor(item)} /></td><td><div className="row-actions"><button className="row-action" aria-label={`Adjust stock for ${item.name}`} title="Adjust stock" onClick={() => onAdjust(item)}><ArrowLeftRight size={15} /></button><button className="row-action" aria-label={`Edit ${item.name}`} title="Edit item" onClick={() => onEdit(item)}><Settings2 size={15} /></button><button className="row-action delete-action" aria-label={`Delete ${item.name}`} title="Delete item" onClick={() => onDelete(item)}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table>{items.length === 0 && <div className="empty-state"><div><Search size={20} /></div><strong>No items found</strong><p>Try changing your search or filters.</p></div>}</div>
    <div className="table-footer"><span>Showing <strong>{items.length ? 1 : 0}–{items.length}</strong> of <strong>{items.length}</strong> results</span><div className="pagination"><button aria-label="Previous page" disabled><ChevronLeft size={16} /></button><button className="current-page">1</button><button aria-label="Next page" disabled><ChevronRight size={16} /></button></div></div>
  </section>
}

function BrowseView({ mode, items, onChoose }: { mode: 'category' | 'location'; items: InventoryItem[]; onChoose: (name: string) => void }) {
  const names = mode === 'category' ? categories : [...new Set(items.map((item) => item.location))]
  const Icon = mode === 'category' ? Tag : MapPin
  return <section className="browse-grid">{names.map((name, index) => {
    const matching = items.filter((item) => (mode === 'category' ? item.category : item.location) === name)
    const units = matching.reduce((total, item) => total + item.quantity, 0)
    const attention = matching.filter((item) => statusFor(item) !== 'In stock').length
    return <button className="browse-card" key={name} onClick={() => onChoose(name)}><div className={`browse-icon browse-tone-${index % 5}`}><Icon size={19} /></div><div className="browse-card-head"><h2>{name}</h2><ArrowUpRight size={16} /></div><p>{mode === 'category' ? `${matching.length} tracked item types` : `${matching.length} item types stored`}</p><div className="browse-stats"><span><strong>{units}</strong> units</span><span className={attention ? 'browse-warning' : ''}>{attention ? `${attention} need attention` : 'All stock healthy'}</span></div></button>
  })}</section>
}

function ReportsView({ items, activity, categoryData, totalUnits, totalValue, onExport }: { items: InventoryItem[]; activity: ActivityItem[]; categoryData: { name: string; value: number }[]; totalUnits: number; totalValue: number; onExport: () => void }) {
  const low = items.filter((item) => statusFor(item) !== 'In stock').length
  const repair = items.filter((item) => item.condition === 'Needs repair').length
  return <div className="reports-view"><div className="report-topline"><div><h2>Inventory overview</h2><p>Snapshot of your school inventory and stock activity.</p></div><button className="secondary-button" onClick={onExport}><ArrowDownToLine size={16} /> Download CSV</button></div><section className="report-stats"><div><span>Estimated inventory value</span><strong>{money(totalValue)}</strong><small>Based on recorded unit values</small></div><div><span>Total units</span><strong>{totalUnits.toLocaleString()}</strong><small>Across {items.length} item types</small></div><div><span>Items below minimum</span><strong className="report-alert">{low}</strong><small>Reorder or review stock</small></div><div><span>Need maintenance</span><strong>{repair}</strong><small>Marked for repair</small></div></section><div className="report-panels"><section className="panel report-category-panel"><div className="panel-heading"><div><h2>Stock by category</h2><p>Current unit distribution</p></div></div><div className="report-bars">{categoryData.map((entry) => <div className="report-bar-row" key={entry.name}><span>{entry.name}</span><div><i style={{ width: `${totalUnits ? entry.value / totalUnits * 100 : 0}%`, background: chartColors[categories.indexOf(entry.name)] }} /></div><strong>{entry.value}</strong></div>)}</div></section><section className="panel report-activity-panel"><div className="panel-heading"><div><h2>Latest stock activity</h2><p>Recent inventory changes</p></div></div><ActivityFeed activity={activity.slice(0, 6)} /></section></div></div>
}

function ItemModal({ item, onClose, onSave }: { item: InventoryItem | null; onClose: () => void; onSave: (item: InventoryItem) => void }) {
  const [form, setForm] = useState<InventoryItem>(() => item ?? { id: crypto.randomUUID(), name: '', category: categories[0], sku: '', location: locations[0], quantity: 0, minimum: 5, condition: 'Good', value: 0, updated: 'Just now' })
  const [error, setError] = useState('')
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.name.trim() || !form.sku.trim() || !form.location.trim()) {
      setError('Complete the item name, SKU, and location.')
      return
    }
    if (form.quantity < 0 || form.minimum < 0 || form.value < 0) {
      setError('Quantity, minimum stock, and value cannot be negative.')
      return
    }
    onSave({ ...form, name: form.name.trim(), sku: form.sku.trim().toUpperCase(), updated: 'Just now' })
  }
  function update<K extends keyof InventoryItem>(key: K, value: InventoryItem[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="modal item-modal" role="dialog" aria-modal="true" aria-labelledby="item-modal-title"><div className="modal-header"><div><span className="modal-icon blue-soft"><Package size={19} /></span><div><h2 id="item-modal-title">{item ? 'Edit inventory item' : 'Add inventory item'}</h2><p>{item ? 'Update item details and stock levels.' : 'Add a new item to your school inventory.'}</p></div></div><button className="icon-button" aria-label="Close" onClick={onClose}><X size={19} /></button></div><form onSubmit={submit}><div className="modal-body form-grid"><label className="full-field">Item name<input value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="e.g. Student Chromebook" autoFocus /></label><label>SKU / asset ID<input value={form.sku} onChange={(event) => update('sku', event.target.value)} placeholder="e.g. TEC-1042" /></label><label>Category<select value={form.category} onChange={(event) => update('category', event.target.value)}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label><label>Storage location<select value={form.location} onChange={(event) => update('location', event.target.value)}>{[...new Set([...locations, form.location])].map((location) => <option key={location}>{location}</option>)}</select></label><label>Condition<select value={form.condition} onChange={(event) => update('condition', event.target.value as Condition)}><option>Excellent</option><option>Good</option><option>Needs repair</option><option>Retired</option></select></label><label>Quantity<input type="number" min="0" step="1" value={form.quantity} onChange={(event) => update('quantity', Number(event.target.value))} /></label><label>Minimum stock<input type="number" min="0" step="1" value={form.minimum} onChange={(event) => update('minimum', Number(event.target.value))} /></label><label className="full-field">Unit value (GHS)<div className="currency-input"><span>GH₵</span><input type="number" min="0" step="0.01" value={form.value} onChange={(event) => update('value', Number(event.target.value))} /></div></label>{error && <p className="form-error full-field">{error}</p>}</div><div className="modal-footer"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button"><Check size={16} />{item ? 'Save changes' : 'Add item'}</button></div></form></section></div>
}

export default App