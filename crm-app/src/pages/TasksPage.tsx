import { useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import heLocale from '@fullcalendar/core/locales/he';
import { useAppStore } from '@/store';
import { generateId } from '@/lib/utils';
import type { CalendarTask } from '@/types';
import { Plus, X, Calendar } from 'lucide-react';

export function TasksPage() {
  const { tasks, cases, addTask, updateTask, deleteTask } = useAppStore();
  const [showForm, setShowForm] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    startDatetime: '',
    endDatetime: '',
    priority: 'בינונית' as CalendarTask['priority'],
    taskType: 'תזכורת' as CalendarTask['taskType'],
    caseId: '',
  });

  const calendarEvents = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    start: t.startDatetime,
    end: t.endDatetime,
    backgroundColor: t.priority === 'גבוהה' ? '#f43f5e' : t.priority === 'בינונית' ? '#B8962E' : '#5A4E3A',
    borderColor: 'transparent',
  }));

  const handleDateClick = (info: { dateStr: string }) => {
    setNewTask((n) => ({ ...n, startDatetime: info.dateStr + 'T09:00', endDatetime: info.dateStr + 'T10:00' }));
    setShowForm(true);
  };

  const handleSubmit = () => {
    if (!newTask.title || !newTask.startDatetime) return;
    addTask({
      id: generateId(),
      title: newTask.title,
      description: newTask.description,
      startDatetime: newTask.startDatetime,
      endDatetime: newTask.endDatetime,
      priority: newTask.priority,
      taskType: newTask.taskType,
      caseId: newTask.caseId || undefined,
      status: 'ממתין',
      createdAt: new Date().toISOString(),
    });
    setShowForm(false);
    setNewTask({ title: '', description: '', startDatetime: '', endDatetime: '', priority: 'בינונית', taskType: 'תזכורת', caseId: '' });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="page-title">משימות ולוח שנה</h2>
          <p className="page-subtitle">{tasks.filter(t => t.status === 'ממתין').length} משימות פתוחות</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={16} />
          משימה חדשה
        </button>
      </div>

      <div className="glass-card p-4">
        <style>{`
          .fc { direction: rtl; font-family: 'Rubik', sans-serif; }
          .fc-toolbar-title { font-size: 1rem !important; font-weight: 600; color: #EDE8DF; }
          .fc-button { background: rgba(255,255,255,0.04) !important; border: 1px solid rgba(184,150,46,0.18) !important; color: #7A6220 !important; font-size: 0.8rem !important; transition: all 0.15s !important; border-radius: 8px !important; }
          .fc-button:hover { background: rgba(59,130,246,0.08) !important; color: #C9A84C !important; border-color: rgba(184,150,46,0.3) !important; }
          .fc-button-active, .fc-button-primary:not(:disabled).fc-button-active { background: linear-gradient(135deg,#3B82F6,#1D4ED8) !important; color: #0F0D0A !important; border-color: transparent !important; font-weight: 600 !important; }
          .fc-col-header-cell { background: rgba(255,255,255,0.015); }
          .fc-col-header-cell-cushion { color: #5A4E3A; font-size: 0.8rem; padding: 8px; text-decoration: none !important; }
          .fc-daygrid-day { background: transparent; }
          .fc-daygrid-day:hover { background: rgba(184,150,46,0.03); }
          .fc-daygrid-day-number { color: #5A4E3A; font-size: 0.8rem; text-decoration: none !important; }
          .fc-day-today { background: rgba(59,130,246,0.04) !important; }
          .fc-day-today .fc-daygrid-day-number { color: #C9A84C !important; font-weight: 700; }
          .fc-scrollgrid { border-color: rgba(184,150,46,0.1) !important; }
          .fc-scrollgrid td, .fc-scrollgrid th { border-color: rgba(59,130,246,0.08) !important; }
          .fc-event { border-radius: 6px; padding: 2px 6px; font-size: 0.75rem; border: none !important; }
          .fc-toolbar { margin-bottom: 16px; }
        `}</style>
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          locale={heLocale}
          events={calendarEvents}
          dateClick={handleDateClick}
          headerToolbar={{
            start: 'prev,next today',
            center: 'title',
            end: 'dayGridMonth,timeGridWeek,timeGridDay',
          }}
          height={600}
          direction="rtl"
          timeZone="Asia/Jerusalem"
        />
      </div>

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-[rgba(59,130,246,0.1)]">
          <h3 className="text-sm font-semibold text-[#EDE8DF] flex items-center gap-2">
            <Calendar size={15} style={{ color: '#60A5FA' }} />
            רשימת משימות
          </h3>
        </div>
        {tasks.length === 0 ? (
          <div className="text-center py-10 text-[#7A6220] text-sm">לחץ על תאריך בלוח השנה להוספת משימה</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>כותרת</th>
                  <th>סוג</th>
                  <th>תאריך</th>
                  <th>עדיפות</th>
                  <th>סטטוס</th>
                  <th>פעולות</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id}>
                    <td className="font-medium text-[#EDE8DF]">{t.title}</td>
                    <td>{t.taskType}</td>
                    <td dir="ltr">{new Date(t.startDatetime).toLocaleDateString('he-IL')}</td>
                    <td>
                      <span className={`status-badge ${
                        t.priority === 'גבוהה' ? 'status-overdue' :
                        t.priority === 'בינונית' ? 'status-open' : 'status-closed'
                      }`}>{t.priority}</span>
                    </td>
                    <td>
                      <select
                        value={t.status}
                        onChange={(e) => updateTask(t.id, { status: e.target.value as CalendarTask['status'] })}
                        className="input-field text-xs py-1 px-2 h-auto"
                      >
                        <option value="ממתין">ממתין</option>
                        <option value="בתהליך">בתהליך</option>
                        <option value="הושלם">הושלם</option>
                        <option value="בוטל">בוטל</option>
                      </select>
                    </td>
                    <td>
                      <button onClick={() => deleteTask(t.id)} className="p-1.5 rounded text-[#7A6220] hover:text-[#E08888] transition-colors">
                        <X size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
          <div className="glass-card p-6 w-full max-w-lg">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-[#EDE8DF]">משימה חדשה</h3>
              <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg text-[#A89070] hover:text-[#EDE8DF] transition-colors">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-[#A89070] block mb-1.5">כותרת *</label>
                <input
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="input-field"
                  placeholder="כותרת המשימה"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[#A89070] block mb-1.5">סוג</label>
                  <select
                    value={newTask.taskType}
                    onChange={(e) => setNewTask({ ...newTask, taskType: e.target.value as CalendarTask['taskType'] })}
                    className="input-field"
                  >
                    <option value="פגישה">פגישה</option>
                    <option value="שיחה">שיחה</option>
                    <option value="תזכורת">תזכורת</option>
                    <option value="דיון">דיון</option>
                    <option value="אחר">אחר</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-[#A89070] block mb-1.5">עדיפות</label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value as CalendarTask['priority'] })}
                    className="input-field"
                  >
                    <option value="גבוהה">גבוהה</option>
                    <option value="בינונית">בינונית</option>
                    <option value="נמוכה">נמוכה</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[#A89070] block mb-1.5">התחלה</label>
                  <input
                    type="datetime-local"
                    value={newTask.startDatetime}
                    onChange={(e) => setNewTask({ ...newTask, startDatetime: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="text-xs text-[#A89070] block mb-1.5">סיום</label>
                  <input
                    type="datetime-local"
                    value={newTask.endDatetime}
                    onChange={(e) => setNewTask({ ...newTask, endDatetime: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-[#A89070] block mb-1.5">קישור לתיק (אופציונלי)</label>
                <select
                  value={newTask.caseId}
                  onChange={(e) => setNewTask({ ...newTask, caseId: e.target.value })}
                  className="input-field"
                >
                  <option value="">-- ללא קישור --</option>
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>{c.debtorName} ({c.internalCaseNumber})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-[#A89070] block mb-1.5">תיאור</label>
                <textarea
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  className="input-field"
                  rows={2}
                />
              </div>
              <div className="flex gap-3">
                <button onClick={handleSubmit} className="btn-primary">שמור משימה</button>
                <button onClick={() => setShowForm(false)} className="btn-secondary">ביטול</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
