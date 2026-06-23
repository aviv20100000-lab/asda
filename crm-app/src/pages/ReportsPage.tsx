import { useAppStore } from '@/store';
import { formatCurrency } from '@/lib/interest';
import {
  ArrowUp, ArrowDown, TrendingUp, TrendingDown,
  Banknote, Users, Scale, CheckCircle,
} from 'lucide-react';

type BadgeVariant = 'positive' | 'negative' | 'neutral';
type Slice = { name: string; value: number; color: string };
type BarItem = { name: string; value: number; color: string };

const CHART_TEXT = '#94a3b8';
const CHART_MUTED = '#71717a';
const GRID = 'rgba(255,255,255,0.045)';
const BURGUNDY = '#8B1A1A';
const EMERALD = '#059669';
const ZINC = '#71717a';
const ZINC_LIGHT = '#a1a1aa';
const AMBER = '#d97706';

const STATUS_COLORS: Record<string, string> = {
  open: BURGUNDY,
  settlement: '#64748b',
  court: AMBER,
  closed: '#52525b',
};

function safeText(value: unknown) {
  return String(value ?? '').trim();
}

function textCandidates(value: unknown) {
  const raw = safeText(value);
  const candidates = [raw];

  if (/[\u00c0-\u00ff]/.test(raw) || raw.includes('×')) {
    try {
      const bytes = Uint8Array.from(raw, (char) => char.charCodeAt(0) & 0xff);
      const repaired = new TextDecoder('utf-8', { fatal: true }).decode(bytes).trim();
      if (repaired && repaired !== raw) candidates.push(repaired);
    } catch {
      // Keep the original value when legacy text cannot be repaired safely.
    }
  }

  return candidates.map((text) => text.replace(/\s+/g, ' ').trim());
}

function normalizeCaseStatus(value: unknown): 'open' | 'settlement' | 'court' | 'closed' | 'other' {
  const values = textCandidates(value);
  if (values.some((text) => text === 'פתוח' || text === 'open' || text.includes('פתוח'))) return 'open';
  if (values.some((text) => text === 'הסדר' || text === 'settlement' || text.includes('הסדר'))) return 'settlement';
  if (values.some((text) => text === 'בית משפט' || text === 'court' || text.includes('משפט'))) return 'court';
  if (values.some((text) => text === 'סגור' || text === 'closed' || text.includes('סגור'))) return 'closed';
  return 'other';
}

function normalizeTaskStatus(value: unknown): 'pending' | 'progress' | 'done' | 'cancelled' | 'other' {
  const values = textCandidates(value);
  if (values.some((text) => text === 'ממתין' || text === 'pending' || text.includes('ממתין'))) return 'pending';
  if (values.some((text) => text === 'בתהליך' || text === 'בתהליך' || text === 'in progress' || text.includes('תהליך'))) return 'progress';
  if (values.some((text) => text === 'הושלם' || text === 'בוצע' || text === 'done' || text === 'completed' || text.includes('הושלם'))) return 'done';
  if (values.some((text) => text === 'בוטל' || text === 'cancelled' || text === 'canceled' || text.includes('בוטל'))) return 'cancelled';
  return 'other';
}

function TrendBadge({ text, variant }: { text: string; variant: BadgeVariant }) {
  const styles: Record<BadgeVariant, string> = {
    positive: 'bg-emerald-500/[0.08] text-emerald-400 border-emerald-500/10',
    negative: 'bg-red-500/[0.08] text-red-400 border-red-500/10',
    neutral: 'bg-zinc-500/[0.08] text-zinc-400 border-zinc-500/10',
  };
  const Icon = variant === 'positive' ? ArrowUp : variant === 'negative' ? ArrowDown : null;

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${styles[variant]}`}>
      {Icon && <Icon size={9} strokeWidth={2.5} />}
      <span dir="rtl">{text}</span>
    </span>
  );
}

function GlassCard({ children, className = '', padding = 'p-6' }: { children: React.ReactNode; className?: string; padding?: string }) {
  return (
    <div
      className={`rounded-2xl ${padding} card-hover-lift ${className}`}
      style={{
        background: 'rgba(24,24,27,0.88)',
        border: '1px solid rgba(255,255,255,0.07)',
        boxShadow: '0 18px 60px rgba(0,0,0,0.28)',
      }}
    >
      {children}
    </div>
  );
}

function KpiIcon({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <div className="flex items-center justify-center w-8 h-8 rounded-xl mb-3" style={{ background: `${color}14`, border: `1px solid ${color}22` }}>
      {children}
    </div>
  );
}

function ChartTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-[13.5px] font-semibold mb-5" style={{ color: 'var(--text-primary)' }}>{children}</h3>;
}

function ChartEmpty({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl" style={{ height: 220, background: 'rgba(255,255,255,0.015)', border: '1px dashed rgba(255,255,255,0.07)' }}>
      <span className="text-[26px] opacity-25">📊</span>
      <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>{label}</p>
    </div>
  );
}

function polarToCartesian(cx: number, cy: number, r: number, angle: number) {
  const rad = (angle - 90) * Math.PI / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  if (endAngle - startAngle >= 359.99) {
    return [
      `M ${cx} ${cy}`,
      `m 0 ${-r}`,
      `A ${r} ${r} 0 1 1 ${cx} ${cy + r}`,
      `A ${r} ${r} 0 1 1 ${cx} ${cy - r}`,
      'Z',
    ].join(' ');
  }
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? 0 : 1;
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

function donutArcPath(cx: number, cy: number, outer: number, inner: number, startAngle: number, endAngle: number) {
  if (endAngle - startAngle >= 359.99) {
    return [
      `M ${cx} ${cy - outer}`,
      `A ${outer} ${outer} 0 1 1 ${cx} ${cy + outer}`,
      `A ${outer} ${outer} 0 1 1 ${cx} ${cy - outer}`,
      `M ${cx} ${cy - inner}`,
      `A ${inner} ${inner} 0 1 0 ${cx} ${cy + inner}`,
      `A ${inner} ${inner} 0 1 0 ${cx} ${cy - inner}`,
      'Z',
    ].join(' ');
  }
  const outerStart = polarToCartesian(cx, cy, outer, endAngle);
  const outerEnd = polarToCartesian(cx, cy, outer, startAngle);
  const innerStart = polarToCartesian(cx, cy, inner, startAngle);
  const innerEnd = polarToCartesian(cx, cy, inner, endAngle);
  const largeArc = endAngle - startAngle <= 180 ? 0 : 1;
  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outer} ${outer} 0 ${largeArc} 0 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerStart.x} ${innerStart.y}`,
    `A ${inner} ${inner} 0 ${largeArc} 1 ${innerEnd.x} ${innerEnd.y}`,
    'Z',
  ].join(' ');
}

function PieSvg({ data }: { data: Slice[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (total <= 0) return <ChartEmpty label="אין תיקים להצגה" />;

  const visibleData = data.filter((item) => item.value > 0);
  const dominant = visibleData.reduce((largest, item) => item.value > largest.value ? item : largest);
  const dominantPercent = Math.round((dominant.value / total) * 100);
  let angle = 0;
  const cx = 150;
  const cy = 91;
  const outer = 78;
  const inner = 50;
  const hasMultipleSlices = visibleData.length > 1;

  return (
    <div className="relative w-full" dir="rtl">
      <svg viewBox="0 0 300 182" width="100%" height="198" role="img" aria-label="סטטוס תיקים לפי אחוזים">
        <circle
          cx={cx}
          cy={cy}
          r={(outer + inner) / 2}
          fill="none"
          stroke="rgba(255,255,255,0.035)"
          strokeWidth={outer - inner}
        />
        {visibleData.map((item) => {
          const start = angle;
          const sweep = (item.value / total) * 360;
          const end = start + sweep;
          angle = end;
          return (
            <path
              key={item.name}
              d={donutArcPath(cx, cy, outer, inner, start, end)}
              fill={item.color}
              fillRule="evenodd"
              stroke={hasMultipleSlices ? 'rgba(9,9,11,0.9)' : 'none'}
              strokeWidth={hasMultipleSlices ? 2 : 0}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none" style={{ transform: 'translateY(-2px)' }}>
        <div className="text-[26px] font-extrabold leading-none" style={{ color: 'rgba(255,255,255,0.97)' }}>
          {dominantPercent}%
        </div>
        <div className="mt-1 text-[11px] font-medium" style={{ color: '#8f96a3' }}>
          {dominant.name}
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 mt-1">
        {visibleData.map((item) => (
          <div key={item.name} className="flex items-center gap-1.5 text-[11.5px]" style={{ color: CHART_TEXT }}>
            <span className="w-[7px] h-[7px] rounded-full" style={{ background: item.color }} />
            <span>{item.name}</span>
            <span dir="ltr" className="font-semibold" style={{ color: 'var(--text-primary)' }}>{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DonutSvg({ data, centerLabel }: { data: Slice[]; centerLabel: string }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (total <= 0) return <ChartEmpty label="אין בעלי דירות רשומים" />;

  let angle = 0;
  const cx = 150;
  const cy = 95;
  const outer = 72;
  const inner = 45;

  return (
    <div className="relative w-full" dir="rtl">
      <svg viewBox="0 0 300 190" width="100%" height="205" role="img" aria-label="חתימות בעלי דירות">
        {data.map((item) => {
          if (item.value <= 0) return null;
          const start = angle;
          const sweep = (item.value / total) * 360;
          const end = start + sweep;
          angle = end;
          return <path key={item.name} d={donutArcPath(cx, cy, outer, inner, start, end)} fill={item.color} stroke="rgba(9,9,11,0.9)" strokeWidth="2" />;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none" style={{ transform: 'translateY(-4px)' }}>
        <div className="text-[22px] font-extrabold leading-none" style={{ color: 'rgba(255,255,255,0.94)' }}>{centerLabel}</div>
        <div className="mt-1 text-[11px]" style={{ color: CHART_MUTED }}>חתמו</div>
      </div>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 -mt-2">
        {data.map((item) => (
          <div key={item.name} className="flex items-center gap-1.5 text-[11.5px]" style={{ color: CHART_TEXT }}>
            <span className="w-2 h-2 rounded-full" style={{ background: item.color }} />
            <span>{item.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function VerticalBars({ data }: { data: BarItem[] }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const chartW = 320;
  const chartH = 210;
  const bottom = 42;
  const top = 16;
  const usableH = chartH - bottom - top;
  const barW = 44;
  const gap = 44;
  const startX = 58;

  return (
    <svg viewBox={`0 0 ${chartW} ${chartH}`} width="100%" height="220" role="img" aria-label="ניתוח חובות">
      {[0.25, 0.5, 0.75, 1].map((ratio) => {
        const y = top + usableH * (1 - ratio);
        return <line key={ratio} x1="24" x2="300" y1={y} y2={y} stroke={GRID} strokeWidth="1" />;
      })}
      {data.map((item, index) => {
        const h = (item.value / max) * usableH;
        const x = startX + index * (barW + gap);
        const y = top + usableH - h;
        return (
          <g key={item.name}>
            <rect x={x} y={y} width={barW} height={Math.max(h, item.value > 0 ? 3 : 0)} rx="7" fill={item.color} />
            <text x={x + barW / 2} y={chartH - 18} textAnchor="middle" fill={CHART_TEXT} fontSize="10.5" fontFamily="Rubik,Assistant,sans-serif">{item.name}</text>
          </g>
        );
      })}
    </svg>
  );
}

function HorizontalBars({ data }: { data: BarItem[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (total <= 0) return <ChartEmpty label="אין נתוני משימות להצגה" />;

  const max = Math.max(...data.map((d) => d.value), 1);
  const chartW = 360;
  const rowH = 43;
  const labelX = 336;
  const barRight = 252;
  const maxW = 190;
  const chartH = Math.max(190, 28 + data.length * rowH);

  return (
    <svg viewBox={`0 0 ${chartW} ${chartH}`} width="100%" height="220" role="img" aria-label="סטטוס משימות">
      {data.map((item, index) => {
        const y = 20 + index * rowH;
        const width = (item.value / max) * maxW;
        const x = barRight - width;
        const percent = Math.round((item.value / total) * 100);
        return (
          <g key={item.name}>
            <text x={labelX} y={y + 13} textAnchor="end" fill={CHART_TEXT} fontSize="12" fontFamily="Rubik,Assistant,sans-serif">{item.name}</text>
            <rect x={barRight - maxW} y={y} width={maxW} height="16" rx="8" fill="rgba(255,255,255,0.04)" />
            <rect x={x} y={y} width={Math.max(width, item.value > 0 ? 4 : 0)} height="16" rx="8" fill={item.color} />
            <text x={barRight - maxW - 12} y={y + 13} textAnchor="end" fill={CHART_MUTED} fontSize="10.5" fontWeight="600" fontFamily="Rubik,Assistant,sans-serif">
              {item.value} ({percent}%)
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function rateBadge(rate: number, positiveThreshold: number): BadgeVariant {
  if (rate === 0) return 'neutral';
  return rate >= positiveThreshold ? 'positive' : 'negative';
}

export function ReportsPage() {
  const { cases: rawCases, propertyOwners: rawOwners, tasks: rawTasks } = useAppStore();
  const cases = rawCases ?? [];
  const propertyOwners = rawOwners ?? [];
  const tasks = rawTasks ?? [];

  const totalOriginal = cases.reduce((s, c) => s + (Number(c.originalDebtAmount) || 0), 0);
  const totalCurrent = cases.reduce((s, c) => s + (Number(c.currentBalance) || 0), 0);
  const collected = Math.max(0, totalOriginal - totalCurrent);
  const collectionRate = totalOriginal > 0 ? Math.round((collected / totalOriginal) * 100) : 0;
  const remainingRate = totalOriginal > 0 ? Math.max(0, 100 - collectionRate) : 0;

  const statusCounts = cases.reduce((acc, item) => {
    const status = normalizeCaseStatus(item.status);
    acc[status] = (acc[status] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const taskCounts = tasks.reduce((acc, item) => {
    const status = normalizeTaskStatus(item.status);
    acc[status] = (acc[status] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const signedCount = propertyOwners.filter((o) => o.agreementSigned).length;
  const signedRate = propertyOwners.length > 0 ? Math.round((signedCount / propertyOwners.length) * 100) : 0;
  const openCases = statusCounts.open ?? 0;
  const openRate = cases.length > 0 ? Math.round((openCases / cases.length) * 100) : 0;
  const completedTasks = taskCounts.done ?? 0;
  const taskCompletion = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const statusData: Slice[] = [
    { name: 'פתוח', value: statusCounts.open ?? 0, color: STATUS_COLORS.open },
    { name: 'הסדר', value: statusCounts.settlement ?? 0, color: STATUS_COLORS.settlement },
    { name: 'בית משפט', value: statusCounts.court ?? 0, color: STATUS_COLORS.court },
    { name: 'סגור', value: statusCounts.closed ?? 0, color: STATUS_COLORS.closed },
    { name: 'אחר', value: statusCounts.other ?? 0, color: '#3f3f46' },
  ];

  const debtData: BarItem[] = [
    { name: 'חוב מקורי', value: totalOriginal, color: BURGUNDY },
    { name: 'יתרה', value: totalCurrent, color: ZINC_LIGHT },
    { name: 'נגבה', value: collected, color: EMERALD },
  ];

  const signatureData: Slice[] = [
    { name: 'חתמו', value: signedCount, color: EMERALD },
    { name: 'לא חתמו', value: Math.max(0, propertyOwners.length - signedCount), color: '#3f3f46' },
  ];

  const taskData: BarItem[] = [
    { name: 'ממתין', value: taskCounts.pending ?? 0, color: ZINC },
    { name: 'בתהליך', value: taskCounts.progress ?? 0, color: BURGUNDY },
    { name: 'הושלם', value: completedTasks, color: EMERALD },
    { name: 'בוטל', value: taskCounts.cancelled ?? 0, color: '#52525b' },
    { name: 'אחר', value: taskCounts.other ?? 0, color: '#a1a1aa' },
  ];

  const kpis = [
    {
      label: 'סה"כ חוב מקורי',
      value: formatCurrency(totalOriginal),
      color: '#fda4af',
      icon: <TrendingDown size={15} color="#fda4af" />,
      badge: { text: `${cases.length} תיקים`, variant: cases.length > 0 ? 'positive' as BadgeVariant : 'neutral' as BadgeVariant },
    },
    {
      label: 'יתרה לגבייה',
      value: formatCurrency(totalCurrent),
      color: '#FCD34D',
      icon: <TrendingDown size={15} color="#FCD34D" />,
      badge: { text: `${remainingRate}% נותר`, variant: remainingRate === 0 ? 'neutral' as BadgeVariant : 'negative' as BadgeVariant },
    },
    {
      label: 'נגבה עד כה',
      value: formatCurrency(collected),
      color: '#6EE7B7',
      icon: <Banknote size={15} color="#6EE7B7" />,
      badge: { text: `${collectionRate}% גבייה`, variant: rateBadge(collectionRate, 50) },
    },
    {
      label: 'חתמו על הסכם',
      value: `${signedCount} / ${propertyOwners.length}`,
      color: '#93C5FD',
      icon: <Users size={15} color="#93C5FD" />,
      badge: { text: `${signedRate}%`, variant: rateBadge(signedRate, 50) },
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in" dir="rtl">
      <div className="anim-enter delay-0 flex items-center justify-between gap-4">
        <div>
          <h2 className="page-title">דוחות וניתוח</h2>
          <p className="page-subtitle">סיכום ביצועים ומדדי מפתח</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-[12px] font-medium" style={{ background: 'rgba(139,26,26,0.08)', border: '1px solid rgba(139,26,26,0.18)', color: 'var(--text-secondary)' }}>
          <TrendingUp size={13} style={{ color: 'var(--burgundy)' }} />
          מדדים בזמן אמת
        </div>
      </div>

      <div className="anim-enter delay-100 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <GlassCard key={kpi.label} padding="p-5">
            <KpiIcon color={kpi.color}>{kpi.icon}</KpiIcon>
            <p className="text-[11.5px] font-medium mb-2" style={{ color: 'var(--text-muted)' }}>{kpi.label}</p>
            <p className="text-[20px] font-bold leading-tight mb-2" style={{ color: kpi.color, direction: 'ltr', textAlign: 'right' }}>{kpi.value}</p>
            <TrendBadge text={kpi.badge.text} variant={kpi.badge.variant} />
          </GlassCard>
        ))}
      </div>

      <div className="anim-enter delay-200 grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'תיקים פתוחים', value: `${openCases}`, sub: `מתוך ${cases.length} תיקים`, icon: <Scale size={14} color="#a78bfa" />, iconColor: '#a78bfa', badge: { text: `${openRate}% פתוחים`, variant: openRate === 0 ? 'neutral' as BadgeVariant : openRate < 50 ? 'positive' as BadgeVariant : 'negative' as BadgeVariant } },
          { label: 'ביצוע משימות', value: `${completedTasks}`, sub: `מתוך ${tasks.length} משימות`, icon: <CheckCircle size={14} color="#6EE7B7" />, iconColor: '#6EE7B7', badge: { text: `${taskCompletion}% הושלם`, variant: rateBadge(taskCompletion, 50) } },
          { label: 'שיעור חתימות', value: `${signedRate}%`, sub: `${signedCount} מתוך ${propertyOwners.length} בעלים`, icon: <Users size={14} color="#93C5FD" />, iconColor: '#93C5FD', badge: { text: signedRate === 0 ? 'אין נתונים' : signedRate >= 50 ? 'מעל יעד' : 'מתחת ליעד', variant: signedRate === 0 ? 'neutral' as BadgeVariant : signedRate >= 50 ? 'positive' as BadgeVariant : 'negative' as BadgeVariant } },
        ].map((metric) => (
          <GlassCard key={metric.label} padding="p-4">
            <KpiIcon color={metric.iconColor}>{metric.icon}</KpiIcon>
            <p className="text-[11px] font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>{metric.label}</p>
            <p className="text-[22px] font-bold mb-1" style={{ color: 'var(--text-primary)', direction: 'ltr', textAlign: 'right' }}>{metric.value}</p>
            <p className="text-[11px] mb-2" style={{ color: 'var(--text-muted)' }}>{metric.sub}</p>
            <TrendBadge text={metric.badge.text} variant={metric.badge.variant} />
          </GlassCard>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="anim-enter delay-300">
          <GlassCard>
            <ChartTitle>סטטוס תיקים</ChartTitle>
            {cases.length > 0 ? <PieSvg data={statusData} /> : <ChartEmpty label="אין תיקים להצגה" />}
          </GlassCard>
        </div>

        <div className="anim-enter delay-350">
          <GlassCard>
            <ChartTitle>ניתוח חובות (₪)</ChartTitle>
            {cases.length > 0 && (totalOriginal > 0 || totalCurrent > 0) ? <VerticalBars data={debtData} /> : <ChartEmpty label="אין נתוני חובות להצגה" />}
          </GlassCard>
        </div>

        <div className="anim-enter delay-400">
          <GlassCard>
            <ChartTitle>חתימות בעלי דירות</ChartTitle>
            {propertyOwners.length > 0 ? <DonutSvg data={signatureData} centerLabel={`${signedRate}%`} /> : <ChartEmpty label="אין בעלי דירות רשומים" />}
          </GlassCard>
        </div>

        <div className="anim-enter delay-500">
          <GlassCard>
            <ChartTitle>סטטוס משימות</ChartTitle>
            {tasks.length > 0 ? <HorizontalBars data={taskData} /> : <ChartEmpty label="אין משימות להצגה" />}
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
