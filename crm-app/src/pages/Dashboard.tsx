import { useAppStore } from '@/store';
import { formatCurrency } from '@/lib/interest';
import { useEffect, useState } from 'react';
import {
  Users, Scale, TrendingUp, AlertTriangle,
  CheckCircle, Clock, ArrowUpRight, Sparkles,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';

/* ── Skeleton components ── */
function SkeletonBlock({ w, h, rounded = '8px' }: { w: number | string; h: number; rounded?: string }) {
  return (
    <div
      className="skeleton"
      style={{ width: w, height: h, borderRadius: rounded, flexShrink: 0 }}
    />
  );
}

function SkeletonStatCard() {
  return (
    <div className="skeleton-card">
      <div className="flex items-start justify-between mb-5">
        <SkeletonBlock w={44} h={44} rounded="12px" />
        <SkeletonBlock w={52} h={20} rounded="999px" />
      </div>
      <SkeletonBlock w="60%" h={12} />
      <div className="mt-3">
        <SkeletonBlock w="40%" h={26} />
      </div>
    </div>
  );
}

function SkeletonTableRow() {
  return (
    <tr>
      {[80, 130, 90, 88, 70].map((w, i) => (
        <td key={i} style={{ padding: '14px 18px', borderBottom: '1px solid rgba(255,255,255,0.035)' }}>
          <SkeletonBlock w={w} h={13} />
        </td>
      ))}
    </tr>
  );
}

function SkeletonChartCard({ height = 200 }: { height?: number }) {
  return (
    <div className="glass-card p-6">
      <SkeletonBlock w="45%" h={14} />
      <div className="mt-2 mb-5"><SkeletonBlock w="30%" h={11} /></div>
      <SkeletonBlock w="100%" h={height} rounded="12px" />
    </div>
  );
}

/* ── Chart tooltip ── */
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p style={{ color: 'var(--text-muted)', marginBottom: 4, fontSize: 11 }}>{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.fill ?? '#8B1A1A', fontWeight: 700, fontSize: 14 }}>
          {p.value}
        </p>
      ))}
    </div>
  );
};

/* ── Stat card — pure CSS hover, no JS tracking ── */
interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  iconBorder: string;
  trend?: number | null;
  accentColor?: string;
  delay: number;
}

function StatCard({ label, value, icon: Icon, iconBg, iconColor, iconBorder, trend, accentColor, delay }: StatCardProps) {
  return (
    <div
      className="stat-card card-hover-lift cursor-default anim-enter"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between mb-5">
        <div className="icon-badge" style={{ background: iconBg, borderColor: iconBorder }}>
          <Icon size={19} style={{ color: iconColor }} />
        </div>
        {trend != null && trend > 0 && (
          <div
            className="flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-full"
            style={{
              background: 'rgba(16,185,129,0.1)',
              color: '#6EE7B7',
              border: '1px solid rgba(16,185,129,0.2)',
            }}
          >
            <ArrowUpRight size={11} />
            {trend}%
          </div>
        )}
      </div>
      <p className="text-[12.5px] font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
        {label}
      </p>
      <p
        className="text-[26px] font-bold tracking-tight leading-none"
        style={{ color: accentColor ?? 'var(--text-primary)' }}
      >
        {value}
      </p>
    </div>
  );
}

/* ════════════════════════════════════
   DASHBOARD
════════════════════════════════════ */
export function Dashboard() {
  const { cases, propertyOwners, tasks } = useAppStore();

  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(t);
  }, []);

  const openCases    = cases.filter(c => c.status === 'פתוח').length;
  const totalDebt    = cases.reduce((s, c) => s + c.currentBalance, 0);
  const signedOwners = propertyOwners.filter(o => o.agreementSigned).length;
  const pendingTasks = tasks.filter(t => t.status === 'ממתין').length;
  const signPct      = propertyOwners.length > 0
    ? Math.round((signedOwners / propertyOwners.length) * 100)
    : 0;

  const stats: Omit<StatCardProps, 'delay'>[] = [
    {
      label: 'סה"כ תיקים', value: cases.length,
      icon: Scale,
      iconBg: 'rgba(139,26,26,0.1)', iconColor: '#f87171', iconBorder: 'rgba(139,26,26,0.22)',
    },
    {
      label: 'תיקים פתוחים', value: openCases,
      icon: AlertTriangle,
      iconBg: 'rgba(245,158,11,0.1)', iconColor: '#FCD34D', iconBorder: 'rgba(245,158,11,0.22)',
      accentColor: '#FCD34D',
    },
    {
      label: 'יתרת חוב כוללת', value: formatCurrency(totalDebt),
      icon: TrendingUp,
      iconBg: 'rgba(239,68,68,0.08)', iconColor: '#FCA5A5', iconBorder: 'rgba(239,68,68,0.2)',
      accentColor: '#fda4af',
    },
    {
      label: 'בעלי דירות', value: propertyOwners.length,
      icon: Users,
      iconBg: 'rgba(59,130,246,0.1)', iconColor: '#93C5FD', iconBorder: 'rgba(59,130,246,0.22)',
      accentColor: '#93C5FD',
    },
    {
      label: 'חתמו על הסכם', value: `${signedOwners} (${signPct}%)`,
      icon: CheckCircle,
      iconBg: 'rgba(16,185,129,0.1)', iconColor: '#6EE7B7', iconBorder: 'rgba(16,185,129,0.22)',
      trend: signPct, accentColor: '#6EE7B7',
    },
    {
      label: 'משימות ממתינות', value: pendingTasks,
      icon: Clock,
      iconBg: 'rgba(139,92,246,0.1)', iconColor: '#C4B5FD', iconBorder: 'rgba(139,92,246,0.22)',
      accentColor: '#C4B5FD',
    },
  ];

  const caseStatusData = [
    { name: 'פתוח',     value: cases.filter(c => c.status === 'פתוח').length,     fill: '#3B82F6' },
    { name: 'הסדר',     value: cases.filter(c => c.status === 'הסדר').length,     fill: '#10B981' },
    { name: 'בית משפט', value: cases.filter(c => c.status === 'בית משפט').length, fill: '#F59E0B' },
    { name: 'סגור',     value: cases.filter(c => c.status === 'סגור').length,     fill: '#475569' },
  ].filter(d => d.value > 0);

  const signatureData = [
    { name: 'חתמו',    value: signedOwners },
    { name: 'לא חתמו', value: Math.max(0, propertyOwners.length - signedOwners) },
  ];

  const floorData = propertyOwners.reduce((acc: Record<string, number>, o) => {
    const f = o.floor || 'לא ידוע';
    acc[f] = (acc[f] || 0) + 1;
    return acc;
  }, {});
  const floorChartData = Object.entries(floorData).slice(0, 8).map(([name, value]) => ({ name, value }));

  const today = new Date().toLocaleDateString('he-IL', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  /* ── Skeleton screen ── */
  if (loading) {
    return (
      <div className="space-y-8">
        <div className="flex items-start justify-between">
          <div className="space-y-2.5">
            <SkeletonBlock w={80} h={11} />
            <SkeletonBlock w={200} h={28} />
            <SkeletonBlock w={160} h={12} />
          </div>
          <SkeletonBlock w={160} h={44} rounded="16px" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonStatCard key={i} />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <SkeletonChartCard height={170} />
          <div className="lg:col-span-2"><SkeletonChartCard height={200} /></div>
        </div>
        <div className="glass-card overflow-hidden">
          <div className="px-6 py-4" style={{ borderBottom: '1px solid var(--border)' }}>
            <SkeletonBlock w={120} h={14} />
            <div className="mt-2"><SkeletonBlock w={90} h={11} /></div>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {[80, 110, 80, 90, 70].map((w, i) => (
                  <th key={i} style={{ padding: '12px 18px', textAlign: 'start' }}>
                    <SkeletonBlock w={w} h={11} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 4 }).map((_, i) => <SkeletonTableRow key={i} />)}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  /* ── Live dashboard ── */
  return (
    <div className="space-y-8">

      {/* Header */}
      <div className="flex items-start justify-between anim-enter delay-0">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles size={14} style={{ color: 'var(--burgundy)' }} />
            <span className="text-[10.5px] font-bold uppercase tracking-widest" style={{ color: 'var(--burgundy)' }}>
              מסך ראשי
            </span>
          </div>
          <h2 className="page-title">שלום, מיכל</h2>
          <p className="page-subtitle">הנה מה שקורה במערכת שלך היום</p>
        </div>
        <div
          className="text-end px-4 py-3 rounded-2xl flex-shrink-0"
          style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}
        >
          <p className="text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>{today}</p>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-5">
        {stats.map((s, i) => (
          <StatCard key={s.label} {...s} delay={i * 65} />
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Signature donut */}
        <div
          className="glass-card card-hover-lift p-6 lg:col-span-1 flex flex-col anim-enter delay-400"
          style={{ minHeight: 260 }}
        >
          <h3 className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            התקדמות חתימות
          </h3>
          <p className="text-[12px] mt-0.5 mb-4" style={{ color: 'var(--text-muted)' }}>
            {signedOwners} מתוך {propertyOwners.length} בעלים חתמו
          </p>
          {propertyOwners.length > 0 ? (
            <div className="flex-1 relative">
              <ResponsiveContainer width="100%" height={170}>
                <PieChart>
                  <Pie
                    data={signatureData}
                    cx="50%" cy="50%"
                    innerRadius={50} outerRadius={72}
                    startAngle={90} endAngle={-270}
                    paddingAngle={3} dataKey="value"
                  >
                    <Cell fill="#059669" />
                    <Cell fill="rgba(255,255,255,0.04)" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[28px] font-bold leading-none" style={{ color: '#6EE7B7' }}>
                  {signPct}%
                </span>
                <span className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>הושלם</span>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>אין נתונים</p>
            </div>
          )}
        </div>

        {/* Case status bar chart */}
        <div className="glass-card card-hover-lift p-6 lg:col-span-2 anim-enter delay-500">
          <h3 className="text-[14px] font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            התפלגות תיקים לפי סטטוס
          </h3>
          {cases.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={caseStatusData} barSize={44}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12, fontFamily: 'Rubik' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                  {caseStatusData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex flex-col items-center justify-center gap-3">
              <Scale size={36} style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
              <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                אין תיקים. הוסף תיק חדש להצגת גרף
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Floor distribution */}
      {floorChartData.length > 0 && (
        <div className="glass-card card-hover-lift p-6 anim-enter delay-600">
          <h3 className="text-[14px] font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            התפלגות דירות לפי קומה
          </h3>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={floorChartData} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
              <Bar dataKey="value" fill="var(--burgundy)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Recent cases table */}
      <div className="glass-card card-hover-lift overflow-hidden anim-enter delay-600">
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: '1px solid var(--border)' }}
        >
          <div>
            <h3 className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              תיקים אחרונים
            </h3>
            <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {cases.length > 0 ? `מציג ${Math.min(5, cases.length)} מתוך ${cases.length}` : 'אין תיקים'}
            </p>
          </div>
        </div>

        {cases.length === 0 ? (
          <div className="empty-state">
            <Scale size={40} style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
            <p>אין תיקים במערכת. הוסף תיק חדש או יבא מאקסל.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>מספר תיק</th>
                  <th>שם חייב</th>
                  <th>ת.ז</th>
                  <th>יתרת חוב</th>
                  <th>סטטוס</th>
                </tr>
              </thead>
              <tbody>
                {cases.slice(0, 5).map((c, i) => (
                  <tr key={c.id} className="anim-enter" style={{ animationDelay: `${650 + i * 55}ms` }}>
                    <td>
                      <span dir="ltr" className="font-medium" style={{ color: '#93C5FD' }}>
                        {c.internalCaseNumber}
                      </span>
                    </td>
                    <td className="font-medium" style={{ color: 'var(--text-primary)' }}>{c.debtorName}</td>
                    <td><span dir="ltr" style={{ color: 'var(--text-muted)' }}>{c.debtorId}</span></td>
                    <td>
                      <span className="font-semibold" style={{ color: '#fda4af' }}>
                        {formatCurrency(c.currentBalance)}
                      </span>
                    </td>
                    <td>
                      <span className={`status-badge ${
                        c.status === 'פתוח'     ? 'status-open'       :
                        c.status === 'הסדר'     ? 'status-settlement' :
                        c.status === 'בית משפט' ? 'status-court'      :
                        'status-closed'
                      }`}>
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
