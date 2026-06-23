import { useAppStore } from '@/store';
import {
  LayoutDashboard, Users, Scale, CalendarDays, FileText,
  BarChart3, Upload, Settings, FolderOpen,
} from 'lucide-react';

function KMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 160" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="22" y1="8"  x2="22"  y2="152" stroke="#8B1A1A" strokeWidth="5.5" strokeLinecap="round" />
      <line x1="32" y1="15" x2="32"  y2="152" stroke="#8B1A1A" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="100" y1="12" x2="32" y2="78"  stroke="#8B1A1A" strokeWidth="5"   strokeLinecap="round" />
      <line x1="32"  y1="82" x2="108" y2="148" stroke="#8B1A1A" strokeWidth="5"   strokeLinecap="round" />
      <path d="M 76 58 Q 38 82 72 108" stroke="#8B1A1A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

const navGroups = [
  {
    label: 'ראשי',
    items: [{ id: 'dashboard', label: 'דשבורד', icon: LayoutDashboard }],
  },
  {
    label: 'ניהול',
    items: [
      { id: 'owners',      label: 'בעלי דירות',    icon: Users },
      { id: 'cases',       label: 'תיקים משפטיים', icon: Scale },
      { id: 'settlements', label: 'לוח סילוקין',   icon: FolderOpen },
    ],
  },
  {
    label: 'פעולות',
    items: [
      { id: 'tasks',   label: 'משימות ולוח שנה', icon: CalendarDays },
      { id: 'letters', label: 'מכתבי התראה',     icon: FileText },
      { id: 'import',  label: 'יבוא אקסל',       icon: Upload },
    ],
  },
  {
    label: 'דוחות',
    items: [{ id: 'reports', label: 'דוחות וניתוח', icon: BarChart3 }],
  },
];

export function Sidebar() {
  const { activePage, setActivePage, propertyOwners, cases } = useAppStore();

  const signedCount = propertyOwners.filter(o => o.agreementSigned).length;
  const signedPct   = propertyOwners.length > 0
    ? Math.round((signedCount / propertyOwners.length) * 100)
    : 0;
  const openCases   = cases.filter(c => c.status === 'פתוח').length;

  return (
    <aside
      className="sidebar-enter h-screen flex flex-col fixed end-0 top-0 z-50 transition-[width] duration-300 w-16 lg:w-72"
      style={{
        background:        'var(--surface-1)',
        borderInlineStart: '1px solid var(--border)',
      }}
    >
      {/* ── Logo & Firm Identity ── */}
      <div
        className="px-3 lg:px-6 pt-5 lg:pt-6 pb-4 lg:pb-5 flex items-center justify-center lg:justify-start"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        {/* Logo mark — always visible */}
        <div
          className="relative flex-shrink-0 w-10 h-10 lg:w-14 lg:h-14 rounded-xl lg:rounded-2xl flex items-center justify-center transition-all duration-300"
          style={{
            background: 'var(--burgundy-subtle)',
            border:     '1px solid var(--burgundy-border)',
            boxShadow:  '0 0 20px rgba(139,26,26,0.18), inset 0 1px 0 rgba(255,255,255,0.06)',
          }}
        >
          <KMark size={28} />
          <span
            className="absolute bottom-0.5 end-0.5 w-2 h-2 rounded-full"
            style={{
              background: 'var(--burgundy)',
              boxShadow:  '0 0 0 2px var(--surface-1)',
              animation:  'glow-pulse 2.5s ease-in-out infinite',
            }}
          />
        </div>

        {/* Firm name — visible only on lg+ */}
        <div className="hidden lg:block min-w-0 flex-1 ms-4">
          <div className="text-[14.5px] font-bold leading-snug truncate" style={{ color: '#F1F5F9' }}>
            ליבן קובי ושות'
          </div>
          <div className="text-[11px] font-medium mt-0.5" style={{ color: 'var(--text-muted)' }}>
            עורכי דין ונוטריון
          </div>
          <div className="mt-2 h-px w-10 rounded-full" style={{ background: 'var(--burgundy)' }} />
        </div>
      </div>

      {/* ── Quick Stats — lg only ── */}
      <div className="hidden lg:block mx-4 mt-4 mb-1">
        <div
          className="rounded-2xl p-4"
          style={{
            background: 'var(--surface-2)',
            border:     '1px solid var(--border)',
            boxShadow:  'inset 0 1px 0 rgba(255,255,255,0.04)',
          }}
        >
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="flex flex-col gap-0.5">
              <span className="text-[18px] font-bold" style={{ color: '#F1F5F9' }}>{cases.length}</span>
              <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>תיקים</span>
            </div>
            <div className="flex flex-col gap-0.5" style={{ borderInline: '1px solid var(--border)' }}>
              <span className="text-[18px] font-bold" style={{ color: '#F1F5F9' }}>{openCases}</span>
              <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>פתוחים</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span
                className="text-[18px] font-bold"
                style={{ color: signedPct >= 50 ? '#10B981' : '#F59E0B' }}
              >
                {signedPct}%
              </span>
              <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>חתמו</span>
            </div>
          </div>

          <div className="mt-3">
            <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
              <div
                className="h-full rounded-full transition-all duration-500 ease-in-out"
                style={{
                  width:      `${signedPct}%`,
                  background: signedPct >= 50
                    ? 'linear-gradient(90deg, #059669, #10B981)'
                    : 'linear-gradient(90deg, var(--burgundy), var(--burgundy-light))',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 overflow-y-auto px-2 py-2">
        {navGroups.map((group) => (
          <div key={group.label}>
            {/* Section label — lg only */}
            <div className="hidden lg:block section-label">{group.label}</div>

            {group.items.map(({ id, label, icon: Icon }) => {
              const isActive =
                activePage === id ||
                (id === 'cases'  && activePage === 'caseDetail') ||
                (id === 'owners' && activePage === 'ownerDetail');

              return (
                <button
                  key={id}
                  onClick={() => setActivePage(id)}
                  title={label}
                  className={`sidebar-item ${isActive ? 'active' : ''} justify-center lg:justify-start`}
                >
                  <Icon size={15} strokeWidth={isActive ? 2.5 : 1.8} className="flex-shrink-0" />
                  <span className="hidden lg:inline flex-1 text-start">{label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* ── Settings ── */}
      <div className="p-2 lg:p-3" style={{ borderTop: '1px solid var(--border)' }}>
        <button
          onClick={() => setActivePage('settings')}
          title="הגדרות"
          className={`sidebar-item w-full ${activePage === 'settings' ? 'active' : ''} justify-center lg:justify-start`}
        >
          <Settings size={15} strokeWidth={1.8} className="flex-shrink-0" />
          <span className="hidden lg:inline flex-1 text-start">הגדרות</span>
        </button>
      </div>
    </aside>
  );
}
