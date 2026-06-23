import { useState } from 'react';
import { useAppStore } from '@/store';
import { Search, Phone, CheckCircle, XCircle, Trash2, FileText } from 'lucide-react';

export function OwnersPage() {
  const { propertyOwners, deleteOwner, setSelectedOwner, setActivePage, projects, activeProjectId } = useAppStore();
  const [search, setSearch] = useState('');

  const filtered = propertyOwners.filter((o) =>
    o.fullName?.toLowerCase().includes(search.toLowerCase()) ||
    o.idNumber?.includes(search) ||
    o.phone?.includes(search)
  );

  const signed = propertyOwners.filter((o) => o.agreementSigned).length;
  const pct    = propertyOwners.length > 0
    ? Math.round((signed / propertyOwners.length) * 100)
    : 0;

  const activeProject = projects.find((p) => p.id === activeProjectId);
  const totalApts = activeProject?.totalApartments ?? propertyOwners.length;
  const sharePerApt = totalApts > 0 ? 1 / totalApts : 0;
  const sharePct = (sharePerApt * 100).toFixed(2);

  return (
    <div className="space-y-6 animate-fade-in">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="page-title">בעלי דירות</h2>
          <p className="page-subtitle">
            {propertyOwners.length} בעלים&nbsp;•&nbsp;{signed} חתמו ({pct}%)
          </p>
        </div>
      </div>

      {/* ── Signature progress bar ── */}
      {propertyOwners.length > 0 && (
        <div
          className="glass-card p-5"
          style={{ borderRadius: '16px' }}
        >
          <div className="flex items-center justify-between mb-3">
            <span
              className="text-[13px] font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              התקדמות חתימות
            </span>
            <span
              className="text-[13px] font-semibold"
              style={{ color: pct >= 50 ? '#6EE7B7' : 'var(--text-secondary)' }}
            >
              {pct}%
            </span>
          </div>
          <div
            className="w-full h-2 rounded-full overflow-hidden"
            style={{ background: 'rgba(255,255,255,0.06)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-700 ease-in-out"
              style={{
                width: `${pct}%`,
                background: pct >= 50
                  ? 'linear-gradient(90deg, #059669, #10B981)'
                  : 'linear-gradient(90deg, var(--burgundy), var(--burgundy-light))',
              }}
            />
          </div>
        </div>
      )}

      {/* ── Search ── */}
      <div className="relative">
        <Search
          size={15}
          className="absolute top-1/2 -translate-y-1/2 pointer-events-none"
          style={{ insetInlineStart: '13px', color: 'var(--text-muted)' }}
        />
        <input
          type="text"
          placeholder="חיפוש לפי שם, ת.ז, טלפון..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input-field"
          style={{ paddingInlineStart: '38px' }}
        />
      </div>

      {/* ── Table ── */}
      <div className="glass-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="empty-state">
            {propertyOwners.length === 0
              ? 'יבא בעלי דירות מאקסל דרך עמוד יבוא אקסל'
              : 'לא נמצאו תוצאות'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>מס"ד</th>
                  <th>שם מלא</th>
                  <th>ת.ז</th>
                  <th>טלפון</th>
                  <th>קומה</th>
                  <th>שטח</th>
                  <th>% מהפרויקט</th>
                  <th>הסכם חתום</th>
                  <th>חתימה מלאה</th>
                  <th>עו"ד מחתים</th>
                  <th>פעולות</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((owner) => (
                  <tr
                    key={owner.id}
                    className="cursor-pointer"
                    onClick={() => {
                      setSelectedOwner(owner.id);
                      setActivePage('ownerDetail');
                    }}
                  >
                    <td style={{ color: 'var(--text-muted)' }}>{owner.serialNumber}</td>

                    <td
                      className="font-medium"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {owner.fullName || '—'}
                    </td>

                    <td>
                      <span dir="ltr" style={{ color: 'var(--text-secondary)' }}>
                        {owner.idNumber || '—'}
                      </span>
                    </td>

                    <td onClick={(e) => e.stopPropagation()}>
                      {owner.phone ? (
                        <a
                          href={`tel:${owner.phone}`}
                          className="flex items-center gap-1.5 transition-all duration-300"
                          style={{ color: '#93C5FD' }}
                          onMouseEnter={e => (e.currentTarget.style.color = '#60A5FA')}
                          onMouseLeave={e => (e.currentTarget.style.color = '#93C5FD')}
                        >
                          <Phone size={13} />
                          <span dir="ltr">{owner.phone}</span>
                        </a>
                      ) : '—'}
                    </td>

                    <td style={{ color: 'var(--text-secondary)' }}>{owner.floor || '—'}</td>

                    <td style={{ color: 'var(--text-secondary)' }}>
                      {owner.area ? `${owner.area} מ"ר` : '—'}
                    </td>

                    <td>
                      <span
                        className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                        style={{ background: 'rgba(99,102,241,0.15)', color: '#A5B4FC' }}
                        dir="ltr"
                      >
                        {sharePct}%
                      </span>
                    </td>

                    <td>
                      {owner.agreementSigned
                        ? <CheckCircle size={16} style={{ color: '#6EE7B7' }} />
                        : <XCircle    size={16} style={{ color: 'var(--text-muted)' }} />}
                    </td>

                    <td>
                      {owner.fullSignature
                        ? <CheckCircle size={16} style={{ color: '#6EE7B7' }} />
                        : <XCircle    size={16} style={{ color: 'var(--text-muted)' }} />}
                    </td>

                    <td
                      className="text-[12px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {owner.signingAttorney || '—'}
                    </td>

                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setSelectedOwner(owner.id);
                            setActivePage('ownerDetail');
                          }}
                          title="פתח פרופיל"
                          className="p-1.5 rounded-lg transition-all duration-300"
                          style={{ color: 'var(--text-muted)' }}
                          onMouseEnter={e => {
                            (e.currentTarget as HTMLElement).style.color = '#93C5FD';
                            (e.currentTarget as HTMLElement).style.background = 'rgba(59,130,246,0.1)';
                          }}
                          onMouseLeave={e => {
                            (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                            (e.currentTarget as HTMLElement).style.background = 'transparent';
                          }}
                        >
                          <FileText size={14} />
                        </button>
                        <button
                          onClick={() => deleteOwner(owner.id)}
                          className="p-1.5 rounded-lg transition-all duration-300"
                          style={{ color: 'var(--text-muted)' }}
                          onMouseEnter={e => {
                            (e.currentTarget as HTMLElement).style.color = '#FCA5A5';
                            (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.1)';
                          }}
                          onMouseLeave={e => {
                            (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                            (e.currentTarget as HTMLElement).style.background = 'transparent';
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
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
