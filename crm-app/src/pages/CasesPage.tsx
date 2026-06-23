import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useAppStore } from '@/store';
import { useForm } from 'react-hook-form';
import { formatCurrency } from '@/lib/interest';
import { generateId } from '@/lib/utils';
import { Plus, Search, X, FileText, Scale, TrendingDown, AlertCircle, Banknote } from 'lucide-react';
import type { LegalCase } from '@/types';

type CaseFormData = {
  internalCaseNumber: string;
  executionOfficeCaseNumber: string;
  status: 'פתוח' | 'הסדר' | 'בית משפט' | 'סגור';
  creditorName: string;
  debtorName: string;
  debtorId: string;
  debtorPhone: string;
  debtorEmail: string;
  originalDebtAmount: string;
  currentBalance: string;
  restrictions: string;
  assignedAttorney: string;
  notes: string;
};

export function CasesPage() {
  const {
    cases, addCase, deleteCase,
    setSelectedCase, setActivePage, settlements, interactions,
  } = useAppStore();

  const [search,          setSearch]          = useState('');
  const [showForm,        setShowForm]        = useState(false);

  const totalDebt        = cases.reduce((s, c) => s + c.currentBalance, 0);
  const thirtyDaysAgoDate = new Date();
  thirtyDaysAgoDate.setDate(thirtyDaysAgoDate.getDate() - 30);
  const thirtyDaysAgo    = thirtyDaysAgoDate.toISOString();
  const casesNoContact   = cases.filter(c =>
    !interactions.some(i => i.caseId === c.id && i.timestamp >= thirtyDaysAgo)
  ).length;
  const thisMonthStart   = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString().split('T')[0];
  const collectedThisMonth = settlements.reduce((sum, s) =>
    sum + s.installmentsTracker
      .filter(i => i.status === 'שולם' && i.paidDate && i.paidDate >= thisMonthStart)
      .reduce((a, i) => a + i.amount, 0), 0);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CaseFormData>({
    defaultValues: { status: 'פתוח', originalDebtAmount: '0', currentBalance: '0' },
  });

  const filtered = cases.filter((c) =>
    c.debtorName?.toLowerCase().includes(search.toLowerCase()) ||
    c.internalCaseNumber?.includes(search) ||
    c.debtorId?.includes(search)
  );

  const onSubmit = (data: CaseFormData) => {
    if (!data.internalCaseNumber || !data.debtorName || !data.debtorId || !data.creditorName) return;
    const newCase: LegalCase = {
      id: generateId(),
      internalCaseNumber: data.internalCaseNumber,
      executionOfficeCaseNumber: data.executionOfficeCaseNumber || undefined,
      status: data.status,
      creditorName: data.creditorName,
      debtorName: data.debtorName,
      debtorId: data.debtorId,
      debtorPhone: data.debtorPhone || undefined,
      debtorEmail: data.debtorEmail || undefined,
      originalDebtAmount: parseFloat(data.originalDebtAmount) || 0,
      currentBalance: parseFloat(data.currentBalance) || 0,
      restrictions: data.restrictions || undefined,
      assignedAttorney: data.assignedAttorney || undefined,
      notes: data.notes || undefined,
      openedDate: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    addCase(newCase);
    reset();
    setShowForm(false);
  };

  const handleDeleteCase = (id: string, debtorName: string) => {
    const confirmed = window.confirm(`למחוק את התיק של ${debtorName}? הפעולה לא ניתנת לשחזור.`);
    if (!confirmed) return;
    deleteCase(id);
  };

  return (
    <div className="space-y-6 animate-fade-in">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="page-title">תיקים משפטיים</h2>
          <p className="page-subtitle">{cases.length} תיקים במערכת</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={15} />
          תיק חדש
        </button>
      </div>

      {/* ── Mini stat cards ── */}
      <div className="grid grid-cols-3 gap-4">
        <div
          className="glass-card p-5 text-center transition-all duration-300 hover:-translate-y-0.5"
          style={{ cursor: 'default' }}
        >
          <div className="flex items-center justify-center mb-2">
            <TrendingDown size={16} style={{ color: '#FCA5A5' }} />
          </div>
          <p className="text-[11.5px] font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
            סה"כ חוב
          </p>
          <p className="text-[17px] font-bold" style={{ color: '#fda4af' }}>
            {formatCurrency(totalDebt)}
          </p>
        </div>

        <div
          className="glass-card p-5 text-center transition-all duration-300 hover:-translate-y-0.5"
          style={{ cursor: 'default' }}
        >
          <div className="flex items-center justify-center mb-2">
            <AlertCircle size={16} style={{ color: '#FCD34D' }} />
          </div>
          <p className="text-[11.5px] font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
            ללא קשר 30 יום
          </p>
          <p className="text-[17px] font-bold" style={{ color: '#FCD34D' }}>
            {casesNoContact}
          </p>
        </div>

        <div
          className="glass-card p-5 text-center transition-all duration-300 hover:-translate-y-0.5"
          style={{ cursor: 'default' }}
        >
          <div className="flex items-center justify-center mb-2">
            <Banknote size={16} style={{ color: '#6EE7B7' }} />
          </div>
          <p className="text-[11.5px] font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
            גבייה החודש
          </p>
          <p className="text-[17px] font-bold" style={{ color: '#6EE7B7' }}>
            {formatCurrency(collectedThisMonth)}
          </p>
        </div>
      </div>

      {/* ── Add Case Modal — rendered via portal to escape any containing-block ancestor ── */}
      {showForm && createPortal(
        <div className="modal-overlay">
          <div className="modal-panel w-full max-w-2xl">
            {/* Modal header */}
            <div
              className="flex items-center justify-between mb-6"
              style={{ paddingBottom: '16px', borderBottom: '1px solid var(--border)' }}
            >
              <h3
                className="text-[17px] font-bold"
                style={{ color: 'var(--text-primary)' }}
              >
                הוסף תיק חדש
              </h3>
              <button
                onClick={() => setShowForm(false)}
                className="flex items-center justify-center w-8 h-8 rounded-xl transition-all duration-300"
                style={{ color: 'var(--text-muted)', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)' }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)';
                  (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.08)';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                  (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)';
                }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[12px] font-medium block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    מספר תיק פנימי *
                  </label>
                  <input
                    {...register('internalCaseNumber')}
                    className="input-field"
                    placeholder="TK-2024-001"
                    dir="ltr"
                  />
                  {errors.internalCaseNumber && (
                    <p className="text-[11px] mt-1" style={{ color: '#FCA5A5' }}>
                      {errors.internalCaseNumber.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-[12px] font-medium block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    מספר תיק הוצל"פ
                  </label>
                  <input {...register('executionOfficeCaseNumber')} className="input-field" dir="ltr" />
                </div>

                <div>
                  <label className="text-[12px] font-medium block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    שם חייב *
                  </label>
                  <input {...register('debtorName')} className="input-field" />
                  {errors.debtorName && (
                    <p className="text-[11px] mt-1" style={{ color: '#FCA5A5' }}>
                      {errors.debtorName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-[12px] font-medium block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    ת.ז / ח.פ *
                  </label>
                  <input {...register('debtorId')} className="input-field" dir="ltr" />
                  {errors.debtorId && (
                    <p className="text-[11px] mt-1" style={{ color: '#FCA5A5' }}>
                      {errors.debtorId.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-[12px] font-medium block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    שם נושה *
                  </label>
                  <input {...register('creditorName')} className="input-field" />
                </div>

                <div>
                  <label className="text-[12px] font-medium block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    סטטוס
                  </label>
                  <select {...register('status')} className="input-field">
                    <option value="פתוח">פתוח</option>
                    <option value="הסדר">הסדר</option>
                    <option value="בית משפט">בית משפט</option>
                    <option value="סגור">סגור</option>
                  </select>
                </div>

                <div>
                  <label className="text-[12px] font-medium block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    טלפון חייב
                  </label>
                  <input {...register('debtorPhone')} className="input-field" dir="ltr" />
                </div>

                <div>
                  <label className="text-[12px] font-medium block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    אימייל חייב
                  </label>
                  <input {...register('debtorEmail')} className="input-field" dir="ltr" />
                  {errors.debtorEmail && (
                    <p className="text-[11px] mt-1" style={{ color: '#FCA5A5' }}>
                      {errors.debtorEmail.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-[12px] font-medium block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    סכום חוב מקורי (₪)
                  </label>
                  <input {...register('originalDebtAmount')} type="number" className="input-field" dir="ltr" />
                </div>

                <div>
                  <label className="text-[12px] font-medium block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    יתרת חוב נוכחית (₪)
                  </label>
                  <input {...register('currentBalance')} type="number" className="input-field" dir="ltr" />
                </div>
              </div>

              <div>
                <label className="text-[12px] font-medium block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  עיקולים והגבלות
                </label>
                <textarea {...register('restrictions')} className="input-field" rows={2} />
              </div>

              <div>
                <label className="text-[12px] font-medium block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  הערות
                </label>
                <textarea {...register('notes')} className="input-field" rows={2} />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary">שמור תיק</button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
                  ביטול
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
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
          placeholder="חיפוש לפי שם, מספר תיק, ת.ז..."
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
            <Scale size={40} style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
            <p>{cases.length === 0 ? 'אין תיקים. לחץ על "תיק חדש" להוספה.' : 'לא נמצאו תוצאות'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>מספר תיק</th>
                  <th>שם חייב</th>
                  <th>ת.ז</th>
                  <th>נושה</th>
                  <th>חוב מקורי</th>
                  <th>יתרה נוכחית</th>
                  <th>סטטוס</th>
                  <th>פעולות</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    className="cursor-pointer"
                    onClick={() => { setSelectedCase(c.id); setActivePage('caseDetail'); }}
                  >
                    <td>
                      <span dir="ltr" className="font-medium" style={{ color: '#93C5FD' }}>
                        {c.internalCaseNumber}
                      </span>
                    </td>
                    <td className="font-medium" style={{ color: 'var(--text-primary)' }}>
                      {c.debtorName}
                    </td>
                    <td>
                      <span dir="ltr" style={{ color: 'var(--text-secondary)' }}>{c.debtorId}</span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{c.creditorName}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{formatCurrency(c.originalDebtAmount)}</td>
                    <td className="font-semibold" style={{ color: '#fda4af' }}>
                      {formatCurrency(c.currentBalance)}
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
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => { setSelectedCase(c.id); setActivePage('caseDetail'); }}
                          title="פתח תיק"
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
                          onClick={() => handleDeleteCase(c.id, c.debtorName)}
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
                          <X size={14} />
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
