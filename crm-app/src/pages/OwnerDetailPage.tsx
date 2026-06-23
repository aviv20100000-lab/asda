import { useState } from 'react';
import { useAppStore } from '@/store';
import { generateId } from '@/lib/utils';
import {
  ArrowRight, Phone, Mail, MessageCircle, MessageSquare, FileText,
  Edit3, Save, X, User, Home, FileCheck, Clock, CheckCircle, XCircle,
} from 'lucide-react';
import type { ActionType, CaseInteraction, SignatureStatus } from '@/types';

const ACTION_ICONS: Record<ActionType, typeof Phone> = {
  'שיחה': Phone,
  'אימייל': Mail,
  'וואטסאפ': MessageCircle,
  'SMS': MessageSquare,
  'מכתב התראה': FileText,
};

const ACTION_COLORS: Record<ActionType, string> = {
  'שיחה': 'sky',
  'אימייל': 'indigo',
  'וואטסאפ': 'emerald',
  'SMS': 'violet',
  'מכתב התראה': 'amber',
};

const ACTION_TYPES: ActionType[] = ['שיחה', 'אימייל', 'וואטסאפ', 'SMS', 'מכתב התראה'];

const SIG_STATUS_COLORS: Record<SignatureStatus, string> = {
  'חתם': 'emerald',
  'לא חתם': 'rose',
  'בתהליך': 'amber',
  'סירב': 'red',
};

export function OwnerDetailPage() {
  const {
    propertyOwners, selectedOwnerId, setActivePage, setSelectedOwner,
    interactions, addInteraction, updateOwner,
  } = useAppStore();

  const owner = propertyOwners.find((o) => o.id === selectedOwnerId);
  const ownerInteractions = interactions
    .filter((i) => i.ownerId === selectedOwnerId)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const [tab, setTab] = useState<'log' | 'details'>('log');
  const [actionType, setActionType] = useState<ActionType>('שיחה');
  const [content, setContent] = useState('');
  const [outcome, setOutcome] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState(owner ? { ...owner } : null);

  if (!owner) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-[#A89070]">בעל הדירה לא נמצא</p>
        <button className="btn-secondary" onClick={() => setActivePage('owners')}>
          <ArrowRight size={16} /> חזרה לרשימה
        </button>
      </div>
    );
  }

  const handleBack = () => {
    setSelectedOwner(null);
    setActivePage('owners');
  };

  const handleLog = () => {
    if (!content.trim()) return;
    const interaction: CaseInteraction = {
      id: generateId(),
      ownerId: owner.id,
      timestamp: new Date().toISOString(),
      actionType,
      content: content.trim(),
      outcome: outcome.trim() || undefined,
      performedBy: 'מיכל',
    };
    addInteraction(interaction);
    setContent('');
    setOutcome('');
    updateOwner(owner.id, { lastContactDate: new Date().toISOString().split('T')[0] });
  };

  const handleSave = () => {
    if (!editData) return;
    updateOwner(owner.id, editData);
    setIsEditing(false);
  };

  const formatDate = (s?: string) => {
    if (!s) return '—';
    return new Date(s).toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const formatDateTime = (s: string) => {
    const d = new Date(s);
    return d.toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start gap-4">
        <button
          onClick={handleBack}
          className="p-2 rounded-lg text-[#A89070] hover:text-[#EDE8DF] hover:bg-[#1a2438] transition-colors mt-1"
        >
          <ArrowRight size={18} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="page-title">{owner.fullName}</h2>
            <span className={`status-badge status-${SIG_STATUS_COLORS[owner.signatureStatus] === 'emerald' ? 'settlement' : SIG_STATUS_COLORS[owner.signatureStatus] === 'amber' ? 'pending' : 'open'}`}>
              {owner.signatureStatus}
            </span>
            {owner.agreementSigned && (
              <span className="flex items-center gap-1 text-xs text-[#6EBF9A] bg-emerald-500/10 px-2 py-0.5 rounded-full">
                <CheckCircle size={12} /> הסכם חתום
              </span>
            )}
          </div>
          <p className="page-subtitle">
            קומה {owner.floor || '—'} • {owner.area ? `${owner.area} מ"ר` : '—'} •{' '}
            {owner.phone && <span dir="ltr">{owner.phone}</span>}
            {!owner.phone && 'אין טלפון'}
          </p>
        </div>
        {owner.phone && (
          <a href={`tel:${owner.phone}`} className="btn-primary gap-2 text-sm">
            <Phone size={15} />
            התקשר
          </a>
        )}
        {owner.phone && (
          <a
            href={`https://wa.me/972${owner.phone.replace(/^0/, '').replace(/-/g, '')}`}
            target="_blank"
            rel="noreferrer"
            className="btn-emerald gap-2 text-sm"
          >
            <MessageCircle size={15} />
            וואטסאפ
          </a>
        )}
      </div>

      {/* Quick info cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="glass-card p-4 text-center">
          <p className="text-xs text-[#7A6220] mb-1">ת.ז</p>
          <p className="font-mono text-[#EDE8DF]" dir="ltr">{owner.idNumber || '—'}</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-xs text-[#7A6220] mb-1">קשר אחרון</p>
          <p className="text-[#EDE8DF] text-sm">{formatDate(owner.lastContactDate)}</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-xs text-[#7A6220] mb-1">פעולות תיעוד</p>
          <p className="font-bold" style={{ color: '#60A5FA' }}>{ownerInteractions.length}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
        {([['log', 'יומן תיעוד', Clock], ['details', 'פרטי בעל דירה', User]] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
              tab === key ? 'text-[#0F0D0A] shadow-lg' : 'hover:bg-white/5'
            }`}
            style={tab === key ? { background: '#3B82F6', color: '#ffffff' } : { color: '#94A3B8' }}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab: Log */}
      {tab === 'log' && (
        <div className="space-y-4">
          {/* New entry form */}
          <div className="glass-card p-5 space-y-4">
            <p className="text-sm font-semibold text-[#C4B5A0]">תיעוד פעולה חדשה</p>

            {/* Action type pills */}
            <div className="flex flex-wrap gap-2">
              {ACTION_TYPES.map((type) => {
                const Icon = ACTION_ICONS[type];
                const color = ACTION_COLORS[type];
                const active = actionType === type;
                return (
                  <button
                    key={type}
                    onClick={() => setActionType(type)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
                      active
                        ? `bg-${color}-500/20 border-${color}-500/50 text-${color}-300`
                        : 'border-transparent bg-white/5 text-[#A89070] hover:bg-white/10 hover:text-[#EDE8DF]'
                    }`}
                    style={active ? {
                      background: `var(--${color}-bg, rgba(99,102,241,0.15))`,
                      borderColor: `var(--${color}-border, rgba(99,102,241,0.4))`,
                      color: `var(--${color}-text, #a5b4fc)`,
                    } : {}}
                  >
                    <Icon size={13} />
                    {type}
                  </button>
                );
              })}
            </div>

            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="input-field"
              rows={3}
              placeholder="תאר את הפעולה שבוצעה..."
            />
            <div className="flex gap-3">
              <input
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                className="input-field flex-1"
                placeholder="תוצאה / הסכם שהושג (אופציונלי)"
              />
              <button
                onClick={handleLog}
                disabled={!content.trim()}
                className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Save size={15} />
                שמור
              </button>
            </div>
          </div>

          {/* Timeline */}
          <div className="space-y-3">
            {ownerInteractions.length === 0 ? (
              <div className="glass-card p-8 text-center text-[#7A6220] text-sm">
                אין תיעוד עדיין. הוסף פעולה ראשונה למעלה.
              </div>
            ) : (
              ownerInteractions.map((interaction) => {
                const Icon = ACTION_ICONS[interaction.actionType];
                const color = ACTION_COLORS[interaction.actionType];
                return (
                  <div key={interaction.id} className="glass-card p-4 flex gap-4">
                    <div
                      className="w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center"
                      style={{ background: `rgba(var(--${color}-rgb,99,102,241),0.15)` }}
                    >
                      <Icon size={16} className={`text-${color}-400`} style={{ color: color === 'sky' ? '#38bdf8' : color === 'indigo' ? '#818cf8' : color === 'emerald' ? '#34d399' : color === 'violet' ? '#a78bfa' : '#fbbf24' }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold text-[#C4B5A0]">{interaction.actionType}</span>
                        <span className="text-xs text-[#7A6220] flex-shrink-0">{formatDateTime(interaction.timestamp)}</span>
                      </div>
                      <p className="text-sm text-[#D8CFC0] leading-relaxed">{interaction.content}</p>
                      {interaction.outcome && (
                        <p className="mt-1.5 text-xs text-[#6EBF9A] bg-emerald-500/10 px-2 py-1 rounded-md inline-block">
                          תוצאה: {interaction.outcome}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Tab: Details */}
      {tab === 'details' && (
        <div className="glass-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-[#C4B5A0]">פרטים אישיים ונכסים</p>
            {isEditing ? (
              <div className="flex gap-2">
                <button onClick={handleSave} className="btn-primary text-xs px-3 py-1.5">
                  <Save size={13} /> שמור
                </button>
                <button onClick={() => { setIsEditing(false); setEditData({ ...owner }); }} className="btn-secondary text-xs px-3 py-1.5">
                  <X size={13} /> ביטול
                </button>
              </div>
            ) : (
              <button onClick={() => { setIsEditing(true); setEditData({ ...owner }); }} className="btn-secondary text-xs px-3 py-1.5">
                <Edit3 size={13} /> עריכה
              </button>
            )}
          </div>

          {/* Personal details */}
          <div>
            <p className="section-label flex items-center gap-2 mb-3"><User size={13} /> פרטים אישיים</p>
            <div className="grid grid-cols-2 gap-4">
              {([
                ['fullName', 'שם מלא', false],
                ['idNumber', 'ת.ז', true],
                ['phone', 'טלפון', true],
                ['email', 'אימייל', true],
                ['birthDate', 'תאריך לידה', false],
                ['contactPerson', 'איש קשר חלופי', false],
              ] as [keyof typeof owner, string, boolean][]).map(([field, label, isLtr]) => (
                <div key={field}>
                  <label className="text-xs text-[#7A6220] block mb-1">{label}</label>
                  {isEditing && editData ? (
                    <input
                      value={(editData[field] as string) ?? ''}
                      onChange={(e) => setEditData({ ...editData, [field]: e.target.value })}
                      className="input-field"
                      dir={isLtr ? 'ltr' : 'rtl'}
                    />
                  ) : (
                    <p className="text-sm text-[#EDE8DF] py-2 px-3 rounded-lg" dir={isLtr ? 'ltr' : 'rtl'}
                      style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(99,102,241,0.08)' }}>
                      {(owner[field] as string) || '—'}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Property details */}
          <div>
            <p className="section-label flex items-center gap-2 mb-3"><Home size={13} /> פרטי נכס</p>
            <div className="grid grid-cols-2 gap-4">
              {([
                ['floor', 'קומה', false],
                ['area', 'שטח (מ"ר)', false],
                ['ownershipType', 'סוג בעלות', false],
                ['propertyShareRatio', 'חלק ברכוש המשותף', false],
                ['deedNumber', 'מספר שטר', true],
                ['attachments', 'הצמדות', false],
                ['mortgage', 'משכנתה', false],
                ['block', 'גוש', true],
                ['plot', 'חלקה', true],
                ['street', 'כתובת', false],
              ] as [keyof typeof owner, string, boolean][]).map(([field, label, isLtr]) => (
                <div key={field}>
                  <label className="text-xs text-[#7A6220] block mb-1">{label}</label>
                  {isEditing && editData ? (
                    <input
                      value={(editData[field] as string) ?? ''}
                      onChange={(e) => setEditData({ ...editData, [field]: e.target.value })}
                      className="input-field"
                      dir={isLtr ? 'ltr' : 'rtl'}
                    />
                  ) : (
                    <p className="text-sm text-[#EDE8DF] py-2 px-3 rounded-lg" dir={isLtr ? 'ltr' : 'rtl'}
                      style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(99,102,241,0.08)' }}>
                      {(owner[field] as string) || '—'}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Signature status */}
          <div>
            <p className="section-label flex items-center gap-2 mb-3"><FileCheck size={13} /> סטטוס חתימה</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-[#7A6220] block mb-1">סטטוס חתימה</label>
                {isEditing && editData ? (
                  <select
                    value={editData.signatureStatus}
                    onChange={(e) => setEditData({ ...editData, signatureStatus: e.target.value as typeof owner.signatureStatus })}
                    className="input-field"
                  >
                    <option>חתם</option>
                    <option>לא חתם</option>
                    <option>בתהליך</option>
                    <option>סירב</option>
                  </select>
                ) : (
                  <p className="text-sm text-[#EDE8DF] py-2 px-3 rounded-lg"
                    style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(99,102,241,0.08)' }}>
                    {owner.signatureStatus}
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs text-[#7A6220] block mb-1">תאריך חתימה</label>
                {isEditing && editData ? (
                  <input
                    type="date"
                    value={editData.signingDate ?? ''}
                    onChange={(e) => setEditData({ ...editData, signingDate: e.target.value })}
                    className="input-field"
                  />
                ) : (
                  <p className="text-sm text-[#EDE8DF] py-2 px-3 rounded-lg"
                    style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(99,102,241,0.08)' }}>
                    {formatDate(owner.signingDate)}
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs text-[#7A6220] block mb-1">הסכם חתום</label>
                {isEditing && editData ? (
                  <select
                    value={editData.agreementSigned ? 'כן' : 'לא'}
                    onChange={(e) => setEditData({ ...editData, agreementSigned: e.target.value === 'כן' })}
                    className="input-field"
                  >
                    <option>כן</option>
                    <option>לא</option>
                  </select>
                ) : (
                  <div className="flex items-center gap-2 py-2 px-3 rounded-lg"
                    style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(99,102,241,0.08)' }}>
                    {owner.agreementSigned
                      ? <><CheckCircle size={15} className="text-[#6EBF9A]" /><span className="text-sm text-[#6EBF9A]">כן</span></>
                      : <><XCircle size={15} className="text-[#7A6220]" /><span className="text-sm text-[#A89070]">לא</span></>}
                  </div>
                )}
              </div>
              <div>
                <label className="text-xs text-[#7A6220] block mb-1">חתימה מלאה</label>
                {isEditing && editData ? (
                  <select
                    value={editData.fullSignature ? 'כן' : 'לא'}
                    onChange={(e) => setEditData({ ...editData, fullSignature: e.target.value === 'כן' })}
                    className="input-field"
                  >
                    <option>כן</option>
                    <option>לא</option>
                  </select>
                ) : (
                  <div className="flex items-center gap-2 py-2 px-3 rounded-lg"
                    style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(99,102,241,0.08)' }}>
                    {owner.fullSignature
                      ? <><CheckCircle size={15} className="text-[#6EBF9A]" /><span className="text-sm text-[#6EBF9A]">כן</span></>
                      : <><XCircle size={15} className="text-[#7A6220]" /><span className="text-sm text-[#A89070]">לא</span></>}
                  </div>
                )}
              </div>
              <div>
                <label className="text-xs text-[#7A6220] block mb-1">עו"ד מחתים</label>
                {isEditing && editData ? (
                  <input
                    value={editData.signingAttorney ?? ''}
                    onChange={(e) => setEditData({ ...editData, signingAttorney: e.target.value })}
                    className="input-field"
                  />
                ) : (
                  <p className="text-sm text-[#EDE8DF] py-2 px-3 rounded-lg"
                    style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(99,102,241,0.08)' }}>
                    {owner.signingAttorney || '—'}
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs text-[#7A6220] block mb-1">מעקב הבא</label>
                {isEditing && editData ? (
                  <input
                    type="date"
                    value={editData.nextFollowUpDate ?? ''}
                    onChange={(e) => setEditData({ ...editData, nextFollowUpDate: e.target.value })}
                    className="input-field"
                  />
                ) : (
                  <p className="text-sm text-[#EDE8DF] py-2 px-3 rounded-lg"
                    style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(99,102,241,0.08)' }}>
                    {formatDate(owner.nextFollowUpDate)}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Notes */}
          {(['signatureNotes', 'registryNotes'] as const).map((field) => (
            <div key={field}>
              <label className="text-xs text-[#7A6220] block mb-1">
                {field === 'signatureNotes' ? 'הערות חתימה' : 'הערות רישום'}
              </label>
              {isEditing && editData ? (
                <textarea
                  value={editData[field] ?? ''}
                  onChange={(e) => setEditData({ ...editData, [field]: e.target.value })}
                  className="input-field"
                  rows={2}
                />
              ) : (
                <p className="text-sm text-[#EDE8DF] py-2 px-3 rounded-lg min-h-[40px]"
                  style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(99,102,241,0.08)' }}>
                  {owner[field] || '—'}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
