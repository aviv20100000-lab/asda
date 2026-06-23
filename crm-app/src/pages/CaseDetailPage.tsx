import { useState } from 'react';
import { useAppStore } from '@/store';
import { formatCurrency } from '@/lib/interest';
import { formatDate, formatDateTime, generateId } from '@/lib/utils';
import type { CaseInteraction, FinancialSettlement, Installment } from '@/types';
import {
  ArrowRight, Phone, Mail, MessageSquare, FileText, Hash,
  Plus, CheckCircle, Clock, X,
} from 'lucide-react';

const ACTION_ICONS: Record<string, React.ReactNode> = {
  'שיחה': <Phone size={14} />,
  'אימייל': <Mail size={14} />,
  'וואטסאפ': <MessageSquare size={14} />,
  'SMS': <Hash size={14} />,
  'מכתב התראה': <FileText size={14} />,
};

const ACTION_COLORS: Record<string, string> = {
  'שיחה': 'text-sky-400 bg-sky-500/10 border-sky-500/20',
  'אימייל': 'text-[#C9A84C] bg-indigo-500/10 border-[rgba(184,150,46,0.4)]/20',
  'וואטסאפ': 'text-[#6EBF9A] bg-emerald-500/10 border-emerald-500/20',
  'SMS': 'text-violet-400 bg-violet-500/10 border-violet-500/20',
  'מכתב התראה': 'text-[#E0B050] bg-amber-500/10 border-amber-500/20',
};

const INSTALLMENT_COLORS: Record<string, string> = {
  'ממתין': 'status-pending',
  'שולם': 'status-settlement',
  'פיגור': 'status-overdue',
  'שולם חלקי': 'status-court',
};

type TabId = 'log' | 'settlement' | 'info';

export function CaseDetailPage() {
  const {
    selectedCaseId, cases, interactions, settlements,
    addInteraction, addSettlement, updateInstallment,
    updateCase, setActivePage, setSelectedCase,
  } = useAppStore();

  const caseData = cases.find((c) => c.id === selectedCaseId);
  const caseInteractions = interactions
    .filter((i) => i.caseId === selectedCaseId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  const caseSettlement = settlements.find((s) => s.caseId === selectedCaseId);

  const [activeTab, setActiveTab] = useState<TabId>('log');
  const [showLogForm, setShowLogForm] = useState(false);
  const [logForm, setLogForm] = useState<{
    actionType: CaseInteraction['actionType'];
    content: string;
    outcome: string;
  }>({ actionType: 'שיחה', content: '', outcome: '' });

  const [settlForm, setSettlForm] = useState({
    totalSettlementAmount: '',
    totalInstallments: '12',
    paymentMethod: 'העברה בנקאית' as FinancialSettlement['paymentMethod'],
    startDate: new Date().toISOString().split('T')[0],
  });

  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState(caseData ? { ...caseData } : null);

  if (!caseData) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-[#A89070]">לא נבחר תיק</p>
        <button className="btn-secondary" onClick={() => setActivePage('cases')}>חזור לרשימה</button>
      </div>
    );
  }

  const totalPaid = (caseSettlement?.installmentsTracker ?? [])
    .filter((i) => i.status === 'שולם' || i.status === 'שולם חלקי')
    .reduce((s, i) => s + i.amount, 0);
  const totalSettlement = caseSettlement?.totalSettlementAmount ?? 0;
  const collectionPct = totalSettlement > 0 ? Math.round((totalPaid / totalSettlement) * 100) : 0;
  const collected = caseData.originalDebtAmount - caseData.currentBalance;
  const collectedPct =
    caseData.originalDebtAmount > 0
      ? Math.round((Math.max(0, collected) / caseData.originalDebtAmount) * 100)
      : 0;

  const handleSaveLog = () => {
    if (!logForm.content.trim()) return;
    addInteraction({
      id: generateId(),
      caseId: caseData.id,
      timestamp: new Date().toISOString(),
      actionType: logForm.actionType,
      content: logForm.content,
      outcome: logForm.outcome || undefined,
    });
    setLogForm({ actionType: 'שיחה', content: '', outcome: '' });
    setShowLogForm(false);
  };

  const handleCreateSettlement = () => {
    const total = parseFloat(settlForm.totalSettlementAmount);
    const count = parseInt(settlForm.totalInstallments);
    if (!total || !count) return;
    const amt = Math.round((total / count) * 100) / 100;
    const start = new Date(settlForm.startDate);
    const installments: Installment[] = Array.from({ length: count }, (_, i) => {
      const due = new Date(start);
      due.setMonth(due.getMonth() + i);
      return {
        installmentNumber: i + 1,
        dueDate: due.toISOString().split('T')[0],
        amount: amt,
        status: 'ממתין',
      };
    });
    addSettlement({
      id: generateId(),
      caseId: caseData.id,
      totalSettlementAmount: total,
      totalInstallments: count,
      paymentMethod: settlForm.paymentMethod,
      startDate: settlForm.startDate,
      installmentsTracker: installments,
      createdAt: new Date().toISOString(),
    });
  };

  const handleSaveEdit = () => {
    if (!editData) return;
    updateCase(caseData.id, {
      ...editData,
      originalDebtAmount: Number(editData.originalDebtAmount),
      currentBalance: Number(editData.currentBalance),
    });
    setIsEditing(false);
  };

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: 'log', label: 'יומן תיעוד', count: caseInteractions.length },
    { id: 'settlement', label: 'לוח סילוקין' },
    { id: 'info', label: 'פרטי תיק' },
  ];

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <button
        onClick={() => { setActivePage('cases'); setSelectedCase(null); }}
        className="flex items-center gap-1.5 text-sm text-[#A89070] hover:text-[#C9A84C] transition-colors"
      >
        <ArrowRight size={15} />
        חזור לתיקים
      </button>

      {/* Header */}
      <div className="glass-card p-5">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-xl font-bold text-[#EDE8DF]">{caseData.debtorName}</h2>
              <span className={`status-badge ${
                caseData.status === 'פתוח' ? 'status-open' :
                caseData.status === 'הסדר' ? 'status-settlement' :
                caseData.status === 'בית משפט' ? 'status-court' : 'status-closed'
              }`}>{caseData.status}</span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#A89070]">
              <span>ת.ז: <span dir="ltr" className="text-[#C4B5A0]">{caseData.debtorId}</span></span>
              {caseData.debtorPhone && (
                <a href={`tel:${caseData.debtorPhone}`} className="flex items-center gap-1 text-sky-400 hover:text-sky-300 transition-colors">
                  <Phone size={13} /><span dir="ltr">{caseData.debtorPhone}</span>
                </a>
              )}
              {caseData.debtorEmail && (
                <a href={`mailto:${caseData.debtorEmail}`} className="flex items-center gap-1 text-[#C9A84C] hover:text-[#D4AF37] transition-colors">
                  <Mail size={13} /><span dir="ltr">{caseData.debtorEmail}</span>
                </a>
              )}
              <span>תיק: <span dir="ltr" className="text-[#E0B050]">{caseData.internalCaseNumber}</span></span>
              {caseData.executionOfficeCaseNumber && (
                <span>הוצל"פ: <span dir="ltr" className="text-[#E0B050]">{caseData.executionOfficeCaseNumber}</span></span>
              )}
            </div>
          </div>
          <div className="text-end">
            <p className="text-xs text-[#7A6220] mb-0.5">יתרת חוב</p>
            <p className="text-2xl font-bold" style={{ color: '#fda4af' }}>{formatCurrency(caseData.currentBalance)}</p>
            <p className="text-xs text-[#5A4E3A]">מתוך {formatCurrency(caseData.originalDebtAmount)}</p>
          </div>
        </div>
        {caseData.originalDebtAmount > 0 && (
          <div className="mt-4">
            <div className="flex justify-between text-xs text-[#7A6220] mb-1.5">
              <span>נגבה: {formatCurrency(Math.max(0, collected))}</span>
              <span className="text-[#6EBF9A]">{collectedPct}%</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${collectedPct}%`, background: 'linear-gradient(90deg,#3B82F6,#10B981)' }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl w-fit" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(59,130,246,0.1)' }}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all"
            style={
              activeTab === tab.id
                ? { background: '#3B82F6', color: '#ffffff', boxShadow: '0 2px 8px rgba(184,150,46,0.3)' }
                : { color: '#94a3b8' }
            }
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className="text-xs px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.15)' }}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ────── TAB: יומן תיעוד ────── */}
      {activeTab === 'log' && (
        <div className="space-y-4">
          {showLogForm ? (
            <div className="glass-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-[#EDE8DF]">הוסף רשומת פעולה</h3>
                <button onClick={() => setShowLogForm(false)} className="text-[#7A6220] hover:text-[#C4B5A0] transition-colors"><X size={16} /></button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-[#A89070] block mb-2">סוג פעולה</label>
                  <div className="flex gap-2 flex-wrap">
                    {(['שיחה', 'אימייל', 'וואטסאפ', 'SMS', 'מכתב התראה'] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setLogForm({ ...logForm, actionType: t })}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                          logForm.actionType === t
                            ? `${ACTION_COLORS[t]} border-current`
                            : 'text-[#7A6220] border-[rgba(99,102,241,0.15)] hover:border-[rgba(99,102,241,0.3)]'
                        }`}
                      >
                        {ACTION_ICONS[t]}{t}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs text-[#A89070] block mb-1.5">תיאור הפעולה *</label>
                  <textarea
                    value={logForm.content}
                    onChange={(e) => setLogForm({ ...logForm, content: e.target.value })}
                    className="input-field"
                    rows={4}
                    placeholder="תאר את השיחה — מה נאמר, מה הוצע, ומה סוכם..."
                    autoFocus
                  />
                </div>
                <div>
                  <label className="text-xs text-[#A89070] block mb-1.5">תוצאה / סיכום קצר</label>
                  <input
                    value={logForm.outcome}
                    onChange={(e) => setLogForm({ ...logForm, outcome: e.target.value })}
                    className="input-field"
                    placeholder="הסכים לשלם / לא ענה / הכחיש חוב / ביקש דחייה..."
                  />
                </div>
                <div className="flex gap-3 pt-1">
                  <button onClick={handleSaveLog} className="btn-primary"><Plus size={15} />שמור פעולה</button>
                  <button onClick={() => setShowLogForm(false)} className="btn-secondary">ביטול</button>
                </div>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowLogForm(true)} className="btn-primary">
              <Plus size={15} />הוסף תיעוד / שיחה
            </button>
          )}

          {caseInteractions.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <Clock size={40} className="mx-auto mb-3 text-[#3D3328]" />
              <p className="text-[#7A6220] text-sm">אין פעולות מתועדות עדיין</p>
              <p className="text-[#5A4E3A] text-xs mt-1">תעד כל שיחה, מייל, או פעולה שבוצעה בתיק</p>
            </div>
          ) : (
            <div className="space-y-3">
              {caseInteractions.map((item) => (
                <div key={item.id} className="glass-card p-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${ACTION_COLORS[item.actionType] ?? 'text-[#A89070] bg-slate-500/10 border-slate-500/20'}`}>
                      {ACTION_ICONS[item.actionType] ?? <FileText size={14} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <span className={`status-badge border text-xs ${ACTION_COLORS[item.actionType] ?? ''}`}>
                          {item.actionType}
                        </span>
                        <span className="text-xs text-[#7A6220]" dir="ltr">{formatDateTime(item.timestamp)}</span>
                      </div>
                      <p className="text-sm text-[#C4B5A0] leading-relaxed whitespace-pre-wrap">{item.content}</p>
                      {item.outcome && (
                        <div className="mt-2 px-3 py-1.5 rounded-lg text-xs" style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.12)' }}>
                          <span className="text-[#E0B050] font-medium">תוצאה: </span>
                          <span className="text-[#A89070]">{item.outcome}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ────── TAB: לוח סילוקין ────── */}
      {activeTab === 'settlement' && (
        <div className="space-y-4">
          {!caseSettlement ? (
            <div className="glass-card p-5">
              <h3 className="text-sm font-semibold text-[#EDE8DF] mb-4">הגדר הסדר תשלומים</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-[#A89070] block mb-1.5">סכום הסדר כולל (₪)</label>
                  <input type="number" value={settlForm.totalSettlementAmount}
                    onChange={(e) => setSettlForm({ ...settlForm, totalSettlementAmount: e.target.value })}
                    className="input-field" placeholder="50000" />
                </div>
                <div>
                  <label className="text-xs text-[#A89070] block mb-1.5">מספר תשלומים</label>
                  <input type="number" value={settlForm.totalInstallments}
                    onChange={(e) => setSettlForm({ ...settlForm, totalInstallments: e.target.value })}
                    className="input-field" min="1" />
                </div>
                <div>
                  <label className="text-xs text-[#A89070] block mb-1.5">אמצעי תשלום</label>
                  <select value={settlForm.paymentMethod}
                    onChange={(e) => setSettlForm({ ...settlForm, paymentMethod: e.target.value as FinancialSettlement['paymentMethod'] })}
                    className="input-field">
                    {['העברה בנקאית', 'שיקים', 'מזומן', 'כרטיס אשראי'].map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-[#A89070] block mb-1.5">תאריך תשלום ראשון</label>
                  <input type="date" value={settlForm.startDate}
                    onChange={(e) => setSettlForm({ ...settlForm, startDate: e.target.value })}
                    className="input-field" />
                </div>
              </div>
              {settlForm.totalSettlementAmount && settlForm.totalInstallments && (
                <div className="mt-3 px-4 py-3 rounded-lg text-sm" style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)' }}>
                  <span className="text-[#6EBF9A]">תשלום חודשי: </span>
                  <span className="text-[#EDE8DF] font-bold">
                    {formatCurrency(parseFloat(settlForm.totalSettlementAmount) / parseInt(settlForm.totalInstallments))}
                  </span>
                  <span className="text-[#A89070] ms-2">× {settlForm.totalInstallments} תשלומים</span>
                </div>
              )}
              <button onClick={handleCreateSettlement} className="btn-emerald mt-4">
                <CheckCircle size={15} />צור לוח סילוקין
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'סה"כ הסדר', value: formatCurrency(totalSettlement), color: 'text-[#EDE8DF]' },
                  { label: 'שולם', value: formatCurrency(totalPaid), color: 'text-[#6EBF9A]' },
                  { label: 'נותר', value: formatCurrency(totalSettlement - totalPaid), color: 'text-[#E08888]' },
                ].map(({ label, value, color }) => (
                  <div key={label} className="glass-card p-4 text-center">
                    <p className="text-xs text-[#7A6220] mb-1">{label}</p>
                    <p className={`text-lg font-bold ${color}`}>{value}</p>
                  </div>
                ))}
              </div>
              <div className="glass-card p-4">
                <div className="flex justify-between text-xs text-[#A89070] mb-2">
                  <span>התקדמות גבייה • {caseSettlement.paymentMethod}</span>
                  <span className="text-[#6EBF9A] font-semibold">{collectionPct}%</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${collectionPct}%`, background: 'linear-gradient(90deg,#3B82F6,#10B981)' }} />
                </div>
              </div>
              <div className="glass-card overflow-hidden">
                <div className="p-4" style={{ borderBottom: '1px solid rgba(99,102,241,0.08)' }}>
                  <h3 className="text-sm font-semibold text-[#EDE8DF]">לוח תשלומים</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead><tr>
                      <th>מס'</th><th>תאריך יעד</th><th>סכום</th><th>סטטוס</th><th>עדכן</th>
                    </tr></thead>
                    <tbody>
                      {caseSettlement.installmentsTracker.map((inst) => (
                        <tr key={inst.installmentNumber}>
                          <td className="text-[#7A6220] font-mono text-xs">#{inst.installmentNumber}</td>
                          <td dir="ltr">{formatDate(inst.dueDate)}</td>
                          <td className="font-medium text-[#EDE8DF]">{formatCurrency(inst.amount)}</td>
                          <td>
                            <span className={`status-badge ${INSTALLMENT_COLORS[inst.status] ?? 'status-closed'}`}>
                              {inst.status}
                            </span>
                          </td>
                          <td>
                            <select
                              value={inst.status}
                              onChange={(e) =>
                                updateInstallment(caseSettlement.id, inst.installmentNumber, {
                                  status: e.target.value as Installment['status'],
                                  paidDate: e.target.value === 'שולם' ? new Date().toISOString().split('T')[0] : undefined,
                                })
                              }
                              className="input-field text-xs py-1 px-2"
                              style={{ width: 'auto', minWidth: '110px' }}
                            >
                              <option value="ממתין">ממתין</option>
                              <option value="שולם">שולם</option>
                              <option value="פיגור">פיגור</option>
                              <option value="שולם חלקי">שולם חלקי</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ────── TAB: פרטי תיק ────── */}
      {activeTab === 'info' && (
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-semibold text-[#EDE8DF]">פרטי התיק</h3>
            {isEditing ? (
              <div className="flex gap-2">
                <button onClick={handleSaveEdit} className="btn-emerald" style={{ fontSize: '13px', padding: '7px 14px' }}>שמור</button>
                <button onClick={() => setIsEditing(false)} className="btn-secondary" style={{ fontSize: '13px', padding: '7px 14px' }}>ביטול</button>
              </div>
            ) : (
              <button onClick={() => { setEditData({ ...caseData }); setIsEditing(true); }} className="btn-secondary" style={{ fontSize: '13px', padding: '7px 14px' }}>עריכה</button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            {(
              [
                { label: 'שם חייב', field: 'debtorName' },
                { label: 'ת.ז / ח.פ', field: 'debtorId', dir: 'ltr' },
                { label: 'שם נושה', field: 'creditorName' },
                { label: 'סטטוס', field: 'status', options: ['פתוח', 'הסדר', 'בית משפט', 'סגור'] },
                { label: 'מספר תיק פנימי', field: 'internalCaseNumber', dir: 'ltr' },
                { label: 'מספר תיק הוצל"פ', field: 'executionOfficeCaseNumber', dir: 'ltr' },
                { label: 'טלפון', field: 'debtorPhone', dir: 'ltr' },
                { label: 'אימייל', field: 'debtorEmail', dir: 'ltr' },
                { label: 'חוב מקורי (₪)', field: 'originalDebtAmount', isNum: true },
                { label: 'יתרה נוכחית (₪)', field: 'currentBalance', isNum: true },
              ] as { label: string; field: string; dir?: string; options?: string[]; isNum?: boolean }[]
            ).map(({ label, field, dir, options, isNum }) => (
              <div key={field}>
                <label className="text-xs text-[#7A6220] block mb-1">{label}</label>
                {isEditing && editData ? (
                  options ? (
                    <select
                      value={(editData as Record<string, unknown>)[field] as string ?? ''}
                      onChange={(e) => setEditData({ ...editData, [field]: e.target.value } as typeof editData)}
                      className="input-field"
                    >
                      {options.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input
                      type={isNum ? 'number' : 'text'}
                      dir={dir}
                      value={(editData as Record<string, unknown>)[field] as string ?? ''}
                      onChange={(e) => setEditData({ ...editData, [field]: e.target.value } as typeof editData)}
                      className="input-field"
                    />
                  )
                ) : (
                  <p dir={dir} className="text-sm text-[#EDE8DF] py-2 px-3 rounded-lg"
                    style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(184,150,46,0.1)' }}>
                    {isNum
                      ? formatCurrency(Number((caseData as unknown as Record<string, unknown>)[field] ?? 0))
                      : ((caseData as unknown as Record<string, unknown>)[field] as string) || '—'}
                  </p>
                )}
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-3">
            {(['restrictions', 'notes'] as const).map((field) => (
              <div key={field}>
                <label className="text-xs text-[#7A6220] block mb-1">
                  {field === 'restrictions' ? 'עיקולים והגבלות' : 'הערות'}
                </label>
                {isEditing && editData ? (
                  <textarea
                    value={(editData as Record<string, unknown>)[field] as string ?? ''}
                    onChange={(e) => setEditData({ ...editData, [field]: e.target.value } as typeof editData)}
                    className="input-field" rows={2}
                  />
                ) : (
                  <p className="text-sm text-[#EDE8DF] py-2 px-3 rounded-lg min-h-[40px]"
                    style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(184,150,46,0.1)' }}>
                    {(caseData as unknown as Record<string, unknown>)[field] as string || '—'}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
