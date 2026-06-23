import { useState } from 'react';
import { useAppStore } from '@/store';
import { generateId } from '@/lib/utils';
import { formatCurrency } from '@/lib/interest';
import { Mail, Send, Plus, X, Printer } from 'lucide-react';
import type { SentLetter } from '@/types';

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const FIRM_LETTERHEAD = `
  <div style="direction:rtl;font-family:Arial,sans-serif;border-bottom:2px solid #1e3a5f;padding-bottom:16px;margin-bottom:24px;display:flex;align-items:center;justify-content:space-between;">
    <div>
      <div style="font-size:20px;font-weight:800;color:#1e3a5f;letter-spacing:-0.3px;">ליבן קובי ושות'</div>
      <div style="font-size:13px;color:#6b7280;margin-top:2px;">עורכי דין ונוטריון</div>
      <div style="font-size:11px;color:#9ca3af;margin-top:6px;line-height:1.6;">
        טל׳: 03-000-0000 &nbsp;|&nbsp; פקס: 03-000-0001<br/>
        דוא״ל: office@liben-law.co.il &nbsp;|&nbsp; www.liben-law.co.il
      </div>
    </div>
    <div style="width:64px;height:80px;display:flex;align-items:center;justify-content:center;">
      <svg width="48" height="64" viewBox="0 0 120 160" fill="none" xmlns="http://www.w3.org/2000/svg">
        <line x1="22" y1="8"  x2="22"  y2="152" stroke="#8B1A1A" stroke-width="5.5" stroke-linecap="round"/>
        <line x1="32" y1="15" x2="32"  y2="152" stroke="#8B1A1A" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="100" y1="12" x2="32" y2="78"  stroke="#8B1A1A" stroke-width="5"   stroke-linecap="round"/>
        <line x1="32"  y1="82" x2="108" y2="148" stroke="#8B1A1A" stroke-width="5"   stroke-linecap="round"/>
        <path d="M 76 58 Q 38 82 72 108" stroke="#8B1A1A" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      </svg>
    </div>
  </div>
`;

const LETTER_TEMPLATES = [
  {
    id: 'warning-1',
    name: 'מכתב התראה ראשון',
    generate: (name: string, id: string, balance: number) => `
      <div style="direction:rtl;font-family:Arial,sans-serif;padding:32px 40px;line-height:1.8;color:#1a1a1a;max-width:700px;margin:0 auto;background:#fff;">
        ${FIRM_LETTERHEAD}
        <div style="font-size:11px;color:#6b7280;margin-bottom:20px;">תאריך: ${new Date().toLocaleDateString('he-IL')}</div>
        <h2 style="color:#1e3a5f;font-size:16px;margin-bottom:20px;font-weight:700;">מכתב התראה ראשון</h2>
        <p style="margin-bottom:14px;">לכבוד,<br/><strong>${escapeHtml(name)}</strong><br/>ת.ז: ${escapeHtml(id)}</p>
        <p style="margin-bottom:14px;">הננו לפנות אליך בעניין חוב בסך <strong style="color:#dc2626">${formatCurrency(balance)}</strong> המגיע לנו ממך.</p>
        <p style="margin-bottom:14px;">הינך מתבקש/ת לסלק את החוב הנ"ל תוך <strong>14 יום</strong> מקבלת מכתב זה.</p>
        <p style="margin-bottom:14px;">במידה ולא יבוצע תשלום, נאלץ לנקוט בהליכים משפטיים על פי דין.</p>
        <div style="margin-top:40px;padding-top:16px;border-top:1px solid #e5e7eb;">
          <p>בכבוד רב,</p>
          <p style="font-weight:700;color:#1e3a5f;margin-top:4px;">ליבן קובי ושות' — עורכי דין ונוטריון</p>
        </div>
      </div>
    `,
  },
  {
    id: 'warning-before-execution',
    name: 'התראה לפני הוצאה לפועל',
    generate: (name: string, id: string, balance: number) => `
      <div style="direction:rtl;font-family:Arial,sans-serif;padding:32px 40px;line-height:1.8;color:#1a1a1a;max-width:700px;margin:0 auto;background:#fff;">
        ${FIRM_LETTERHEAD}
        <div style="font-size:11px;color:#6b7280;margin-bottom:20px;">תאריך: ${new Date().toLocaleDateString('he-IL')}</div>
        <h2 style="color:#dc2626;font-size:16px;margin-bottom:20px;font-weight:700;border-bottom:2px solid #dc2626;padding-bottom:8px;">התראה לפני הוצאה לפועל</h2>
        <p style="margin-bottom:14px;">לכבוד,<br/><strong>${escapeHtml(name)}</strong><br/>ת.ז: ${escapeHtml(id)}</p>
        <p style="margin-bottom:14px;">על אף פניותינו הקודמות, חובך בסך <strong style="color:#dc2626">${formatCurrency(balance)}</strong> טרם נפרע.</p>
        <p style="margin-bottom:14px;"><strong>הינך מוזהר/ת בזאת כי אם לא תסלק חובך תוך 7 ימים</strong>, נגיש תביעה ללשכת ההוצאה לפועל.</p>
        <p style="margin-bottom:14px;">הגשת תביעה תגרור עלויות משפטיות נוספות שיחולו עליך.</p>
        <div style="margin-top:40px;padding-top:16px;border-top:1px solid #e5e7eb;">
          <p style="color:#dc2626;font-weight:700;">לסילוק החוב לאלתר,</p>
          <p style="font-weight:700;color:#1e3a5f;margin-top:4px;">ליבן קובי ושות' — עורכי דין ונוטריון</p>
        </div>
      </div>
    `,
  },
  {
    id: 'final-warning',
    name: 'מכתב דרישה סופי',
    generate: (name: string, id: string, balance: number) => `
      <div style="direction:rtl;font-family:Arial,sans-serif;padding:32px 40px;line-height:1.8;color:#1a1a1a;max-width:700px;margin:0 auto;background:#fff;">
        ${FIRM_LETTERHEAD}
        <div style="font-size:11px;color:#6b7280;margin-bottom:20px;">תאריך: ${new Date().toLocaleDateString('he-IL')}</div>
        <h2 style="color:#7f1d1d;font-size:16px;margin-bottom:20px;font-weight:800;border-bottom:3px solid #dc2626;padding-bottom:8px;">מכתב דרישה סופי ואחרון</h2>
        <p style="margin-bottom:14px;">לכבוד,<br/><strong>${escapeHtml(name)}</strong><br/>ת.ז: ${escapeHtml(id)}</p>
        <p style="margin-bottom:14px;">זוהי הודעה אחרונה לפני נקיטת הליכים משפטיים מלאים.</p>
        <p style="margin-bottom:14px;">סכום החוב: <strong style="color:#dc2626;font-size:1.15em">${formatCurrency(balance)}</strong></p>
        <p style="margin-bottom:14px;">יש לשלם את מלוא הסכום תוך <strong>48 שעות</strong> ממכתב זה.</p>
        <div style="background:#fff5f5;border:1px solid #fecaca;border-radius:6px;padding:12px 16px;margin:20px 0;font-size:13px;color:#7f1d1d;">
          ⚠️ אי-ציות להודעה זו יגרור הגשת תביעה מיידית ועלויות משפטיות נוספות.
        </div>
        <div style="margin-top:40px;padding-top:16px;border-top:1px solid #e5e7eb;">
          <p style="color:#7f1d1d;font-weight:700;">ללא ברירה אחרת,</p>
          <p style="font-weight:700;color:#1e3a5f;margin-top:4px;">ליבן קובי ושות' — עורכי דין ונוטריון</p>
        </div>
      </div>
    `,
  },
];

export function LettersPage() {
  const { cases, sentLetters, addSentLetter, updateLetterStatus } = useAppStore();
  const [showCompose, setShowCompose] = useState(false);
  const [selectedCaseId, setSelectedCaseId] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState(LETTER_TEMPLATES[0].id);
  const [preview, setPreview] = useState('');

  const updatePreview = (caseId: string, templateId: string) => {
    const c = cases.find((x) => x.id === caseId);
    const tmpl = LETTER_TEMPLATES.find((t) => t.id === templateId);
    if (c && tmpl) setPreview(tmpl.generate(c.debtorName, c.debtorId, c.currentBalance));
  };

  const handleSend = () => {
    const selectedCase = cases.find((c) => c.id === selectedCaseId);
    if (!selectedCase) return;
    const tmpl = LETTER_TEMPLATES.find((t) => t.id === selectedTemplate)!;
    const confirmed = window.confirm(`לשלוח את ${tmpl.name} ל${selectedCase.debtorName}?`);
    if (!confirmed) return;
    addSentLetter({
      id: generateId(),
      caseId: selectedCase.id,
      letterType: tmpl.name,
      templateId: tmpl.id,
      sentDate: new Date().toISOString(),
      status: 'נשלח',
      recipientName: selectedCase.debtorName,
      recipientEmail: selectedCase.debtorEmail,
    });
    setShowCompose(false);
    setPreview('');
    setSelectedCaseId('');
  };

  const handlePrint = () => {
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`<html><head><title>מכתב</title></head><body style="margin:0">${preview}</body></html>`);
    win.document.close();
    win.print();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="page-title">מכתבי התראה</h2>
          <p className="page-subtitle">{sentLetters.length} מכתבים נשלחו</p>
        </div>
        <button onClick={() => setShowCompose(true)} className="btn-primary">
          <Plus size={16} />
          שלח מכתב
        </button>
      </div>

      {showCompose && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)' }}>
          <div className="glass-card p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold text-white">שלח מכתב התראה</h3>
              <button onClick={() => setShowCompose(false)} className="p-1.5 rounded-lg text-[#475569] hover:text-white transition-colors">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-[#475569] block mb-1.5">בחר תיק:</label>
                <select value={selectedCaseId} onChange={(e) => { setSelectedCaseId(e.target.value); updatePreview(e.target.value, selectedTemplate); }} className="input-field">
                  <option value="">-- בחר תיק --</option>
                  {cases.map((c) => <option key={c.id} value={c.id}>{c.debtorName} ({c.internalCaseNumber})</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-[#475569] block mb-1.5">תבנית מכתב:</label>
                <select value={selectedTemplate} onChange={(e) => { setSelectedTemplate(e.target.value); if (selectedCaseId) updatePreview(selectedCaseId, e.target.value); }} className="input-field">
                  {LETTER_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              {preview && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs text-[#475569]">תצוגה מקדימה:</label>
                    <button onClick={handlePrint} className="btn-secondary text-xs py-1 px-3 h-auto gap-1.5">
                      <Printer size={13} />
                      הדפס
                    </button>
                  </div>
                  <div className="rounded-lg overflow-hidden border border-white/10 bg-white" dangerouslySetInnerHTML={{ __html: preview }} />
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button onClick={handleSend} disabled={!selectedCaseId} className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed">
                  <Send size={15} />
                  שלח התראה
                </button>
                <button onClick={() => setShowCompose(false)} className="btn-secondary">ביטול</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-white/5 flex items-center gap-2">
          <Mail size={15} className="text-blue-400" />
          <h3 className="text-sm font-semibold text-white">מכתבים שנשלחו</h3>
        </div>
        {sentLetters.length === 0 ? (
          <div className="text-center py-10 text-[#475569] text-sm">טרם נשלחו מכתבים</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>נמען</th>
                  <th>סוג מכתב</th>
                  <th>תאריך שליחה</th>
                  <th>סטטוס</th>
                  <th>עדכן סטטוס</th>
                </tr>
              </thead>
              <tbody>
                {sentLetters.map((l) => (
                  <tr key={l.id}>
                    <td className="font-medium text-white">{l.recipientName}</td>
                    <td>{l.letterType}</td>
                    <td dir="ltr">{new Date(l.sentDate).toLocaleDateString('he-IL')}</td>
                    <td>
                      <span className={`status-badge ${l.status === 'נשלח' ? 'status-open' : l.status === 'נמסר' ? 'status-settlement' : 'status-signed'}`}>{l.status}</span>
                    </td>
                    <td>
                      <select value={l.status} onChange={(e) => updateLetterStatus(l.id, e.target.value as SentLetter['status'])} className="input-field text-xs py-1 px-2 h-auto">
                        <option value="נשלח">נשלח</option>
                        <option value="נמסר">נמסר</option>
                        <option value="נפתח">נפתח</option>
                      </select>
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
