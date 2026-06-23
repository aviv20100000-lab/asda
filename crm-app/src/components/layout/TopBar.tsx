import { Bell, Search, ChevronDown } from 'lucide-react';
import { useAppStore } from '@/store';

/* ── KMark Logo (compact) — reused in topbar ── */
function KMarkSmall() {
  return (
    <svg width="20" height="26" viewBox="0 0 120 160" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="22" y1="8"  x2="22"  y2="152" stroke="#8B1A1A" strokeWidth="5.5" strokeLinecap="round" />
      <line x1="32" y1="15" x2="32"  y2="152" stroke="#8B1A1A" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="100" y1="12" x2="32" y2="78"  stroke="#8B1A1A" strokeWidth="5"   strokeLinecap="round" />
      <line x1="32"  y1="82" x2="108" y2="148" stroke="#8B1A1A" strokeWidth="5"   strokeLinecap="round" />
      <path d="M 76 58 Q 38 82 72 108" stroke="#8B1A1A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

const pageTitles: Record<string, { title: string; subtitle: string }> = {
  dashboard:   { title: 'דשבורד',           subtitle: 'סקירה כללית של המערכת' },
  owners:      { title: 'בעלי דירות',        subtitle: 'ניהול בעלי הדירות והסכמים' },
  ownerDetail: { title: 'פרופיל בעל דירה',   subtitle: 'פרטים אישיים ויומן תיעוד' },
  cases:       { title: 'תיקים משפטיים',     subtitle: 'ניהול תיקי גבייה ועורכי דין' },
  caseDetail:  { title: 'תיק משפטי',         subtitle: 'יומן תיעוד ולוח סילוקין' },
  tasks:       { title: 'משימות ולוח שנה',   subtitle: 'לוח שנה ומעקב משימות' },
  letters:     { title: 'מכתבי התראה',       subtitle: 'שליחה ומעקב מכתבים' },
  settlements: { title: 'לוח סילוקין',       subtitle: 'הסדרי תשלום ופריסות' },
  reports:     { title: 'דוחות',             subtitle: 'ניתוח נתונים ומדדי ביצוע' },
  import:      { title: 'יבוא אקסל',         subtitle: 'טעינת נתונים ממקורות חיצוניים' },
  settings:    { title: 'הגדרות',            subtitle: 'הגדרות המערכת' },
};

export function TopBar() {
  const activePage = useAppStore((s) => s.activePage);
  const { title, subtitle } = pageTitles[activePage] ?? { title: '', subtitle: '' };

  return (
    <header
      className="topbar-enter h-16 fixed top-0 end-16 lg:end-72 start-0 z-40 flex items-center justify-between px-4 lg:px-6 transition-[right,left] duration-300"
      style={{
        background:    'var(--surface-1)',
        borderBottom:  '1px solid var(--border)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        boxShadow:     '0 1px 0 rgba(255,255,255,0.03)',
      }}
    >
      {/* ── Right side (RTL: start = right) — Firm + Page Title ── */}
      <div className="flex items-center gap-4 min-w-0">
        {/* Logo pill */}
        <div
          className="flex items-center justify-center w-9 h-9 rounded-xl flex-shrink-0"
          style={{
            background: 'var(--burgundy-subtle)',
            border:     '1px solid var(--burgundy-border)',
          }}
        >
          <KMarkSmall />
        </div>

        {/* Firm name */}
        <div
          className="flex-shrink-0"
          style={{ borderInlineEnd: '1px solid var(--border)', paddingInlineEnd: '16px', marginInlineEnd: '4px' }}
        >
          <div className="text-[13.5px] font-bold text-white leading-none">
            ליבן קובי ושות'
          </div>
          <div className="text-[10px] mt-0.5 font-medium" style={{ color: 'var(--text-muted)' }}>
            עורכי דין ונוטריון
          </div>
        </div>

        {/* Current page */}
        {title && (
          <div className="min-w-0">
            <div
              className="text-[14px] font-semibold leading-tight truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              {title}
            </div>
            <div
              className="text-[11px] mt-0.5 truncate"
              style={{ color: 'var(--text-muted)' }}
            >
              {subtitle}
            </div>
          </div>
        )}
      </div>

      {/* ── Left side (RTL: end = left) — Actions ── */}
      <div className="flex items-center gap-3 flex-shrink-0">
        {/* Search */}
        <div className="relative">
          <Search
            size={13}
            className="absolute top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ insetInlineStart: '12px', color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            placeholder="חיפוש מהיר..."
            className="input-field h-9 w-44"
            style={{
              paddingInlineStart: '34px',
              borderRadius: '999px',
              fontSize: '12.5px',
            }}
          />
        </div>

        {/* Notification bell */}
        <button
          className="relative flex items-center justify-center w-9 h-9 rounded-xl transition-all duration-300"
          style={{
            background: 'rgba(255,255,255,0.04)',
            border:     '1px solid var(--border-md)',
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.07)';
            (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-hover)';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)';
            (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-md)';
          }}
        >
          <Bell size={15} style={{ color: 'var(--text-secondary)' }} />
          {/* Burgundy notification dot */}
          <span
            className="absolute top-1.5 end-1.5 w-2 h-2 rounded-full"
            style={{
              background: 'var(--burgundy)',
              boxShadow:  '0 0 6px rgba(139,26,26,0.6)',
              animation:  'pulse-dot 2s ease-in-out infinite',
            }}
          />
        </button>

        {/* User chip */}
        <div
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl cursor-pointer transition-all duration-300"
          style={{
            background: 'rgba(255,255,255,0.04)',
            border:     '1px solid var(--border-md)',
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.07)';
            (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-hover)';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)';
            (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-md)';
          }}
        >
          {/* Avatar */}
          <div
            className="w-6 h-6 rounded-lg flex items-center justify-center text-white text-[11px] font-bold flex-shrink-0"
            style={{ background: 'var(--burgundy)' }}
          >
            מ
          </div>
          <span
            className="text-[13px] font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            מיכל
          </span>
          <ChevronDown size={12} style={{ color: 'var(--text-muted)' }} />
        </div>
      </div>
    </header>
  );
}
