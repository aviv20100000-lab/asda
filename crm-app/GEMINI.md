# ליבן קובי ושות' — CRM קוד מקור מלא

## מידע כללי
- React 18 + Vite + TypeScript
- Tailwind CSS + RTL עברית
- Zustand לניהול state (localStorage persist)
- עיצוב: Dark Matte Gold — רקע #0F0D0A, זהב #B8962E/#C9A84C
- Live URL: https://crm-app-iota-wheat.vercel.app

---
## src/types/index.ts
```
export type CaseStatus = 'פתוח' | 'הסדר' | 'בית משפט' | 'סגור';
export type ActionType = 'שיחה' | 'מכתב התראה' | 'וואטסאפ' | 'SMS' | 'אימייל';
export type LetterStatus = 'נשלח' | 'נמסר' | 'נפתח';
export type InstallmentStatus = 'ממתין' | 'שולם' | 'פיגור' | 'שולם חלקי';
export type TaskPriority = 'גבוהה' | 'בינונית' | 'נמוכה';
export type TaskStatus = 'ממתין' | 'בתהליך' | 'הושלם' | 'בוטל';
export type PaymentMethod = 'העברה בנקאית' | 'שיקים' | 'מזומן' | 'כרטיס אשראי';
export type OwnershipType = 'בעלות' | 'חכירה' | 'שכירות' | 'אחר';
export type SignatureStatus = 'חתם' | 'לא חתם' | 'בתהליך' | 'סירב';

export interface PropertyOwner {
  id: string;
  serialNumber: string;
  agreementSigned: boolean;
  fullSignature: boolean;
  fullName: string;
  idNumber: string;
  sharedPropertyShare: string;
  signingDate?: string;
  propertyShareRatio: string;
  phone: string;
  email: string;
  ownershipType: OwnershipType;
  relativeShare: string;
  floor: string;
  area: string;
  deedNumber: string;
  attachments: string;
  contactPerson: string;
  mortgage: string;
  registryNotes: string;
  birthDate?: string;
  livingInApartment: boolean;
  disability: boolean;
  signatureNotes: string;
  signingAttorney: string;
  signatureStatus: SignatureStatus;
  lastContactDate?: string;
  nextFollowUpDate?: string;
  block?: string;
  plot?: string;
  street?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LegalCase {
  id: string;
  internalCaseNumber: string;
  executionOfficeCaseNumber?: string;
  status: CaseStatus;
  creditorName: string;
  debtorName: string;
  debtorId: string;
  debtorPhone?: string;
  debtorEmail?: string;
  debtorAddress?: string;
  originalDebtAmount: number;
  currentBalance: number;
  interestRate?: number;
  restrictions?: string;
  openedDate: string;
  lastActionDate?: string;
  assignedAttorney?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  debtAgingDays?: number;
  debtCategory?: 'שוטף' | '30-60 יום' | '60-90 יום' | 'מעל 90 יום';
}

export interface CaseInteraction {
  id: string;
  caseId?: string;
  ownerId?: string;
  timestamp: string;
  actionType: ActionType;
  content: string;
  performedBy?: string;
  outcome?: string;
}

export interface SentLetter {
  id: string;
  caseId: string;
  letterType: string;
  templateId: string;
  sentDate: string;
  status: LetterStatus;
  recipientName: string;
  recipientEmail?: string;
  trackingNumber?: string;
}

export interface Installment {
  installmentNumber: number;
  dueDate: string;
  amount: number;
  paidDate?: string;
  status: InstallmentStatus;
  notes?: string;
}

export interface FinancialSettlement {
  id: string;
  caseId: string;
  totalSettlementAmount: number;
  totalInstallments: number;
  paymentMethod: PaymentMethod;
  startDate: string;
  endDate?: string;
  installmentsTracker: Installment[];
  notes?: string;
  createdAt: string;
}

export interface CalendarTask {
  id: string;
  caseId?: string;
  propertyOwnerId?: string;
  title: string;
  description?: string;
  startDatetime: string;
  endDatetime: string;
  priority: TaskPriority;
  status: TaskStatus;
  taskType: 'פגישה' | 'שיחה' | 'תזכורת' | 'דיון' | 'אחר';
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  block: string;
  plot: string;
  street: string;
  city: string;
  totalApartments: number;
  amidarApartments: number;
  privateApartments: number;
  owners: PropertyOwner[];
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalCases: number;
  openCases: number;
  totalDebt: number;
  collectedThisMonth: number;
  totalOwners: number;
  signedOwners: number;
  pendingFollowUps: number;
  overdueInstallments: number;
}
```

---
## src/store/index.ts
```
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  LegalCase, PropertyOwner, CaseInteraction, SentLetter,
  FinancialSettlement, CalendarTask, Project, Installment
} from '@/types';

interface AppState {
  cases: LegalCase[];
  propertyOwners: PropertyOwner[];
  interactions: CaseInteraction[];
  sentLetters: SentLetter[];
  settlements: FinancialSettlement[];
  tasks: CalendarTask[];
  projects: Project[];
  activePage: string;
  selectedCaseId: string | null;
  selectedOwnerId: string | null;
  addCase: (c: LegalCase) => void;
  updateCase: (id: string, updates: Partial<LegalCase>) => void;
  deleteCase: (id: string) => void;
  addOwners: (owners: PropertyOwner[]) => void;
  updateOwner: (id: string, updates: Partial<PropertyOwner>) => void;
  deleteOwner: (id: string) => void;
  addInteraction: (i: CaseInteraction) => void;
  addSentLetter: (l: SentLetter) => void;
  updateLetterStatus: (id: string, status: SentLetter['status']) => void;
  addSettlement: (s: FinancialSettlement) => void;
  updateInstallment: (settlementId: string, installmentNumber: number, updates: Partial<Installment>) => void;
  addTask: (t: CalendarTask) => void;
  updateTask: (id: string, updates: Partial<CalendarTask>) => void;
  deleteTask: (id: string) => void;
  addProject: (p: Project) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  setActivePage: (page: string) => void;
  setSelectedCase: (id: string | null) => void;
  setSelectedOwner: (id: string | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      cases: [],
      propertyOwners: [],
      interactions: [],
      sentLetters: [],
      settlements: [],
      tasks: [],
      projects: [],
      activePage: 'dashboard',
      selectedCaseId: null,
      selectedOwnerId: null,

      addCase: (c) => set((s) => ({ cases: [...s.cases, c] })),
      updateCase: (id, updates) => set((s) => ({
        cases: s.cases.map((c) => c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c)
      })),
      deleteCase: (id) => set((s) => ({ cases: s.cases.filter((c) => c.id !== id) })),

      addOwners: (owners) => set((s) => ({ propertyOwners: [...s.propertyOwners, ...owners] })),
      updateOwner: (id, updates) => set((s) => ({
        propertyOwners: s.propertyOwners.map((o) => o.id === id ? { ...o, ...updates, updatedAt: new Date().toISOString() } : o)
      })),
      deleteOwner: (id) => set((s) => ({ propertyOwners: s.propertyOwners.filter((o) => o.id !== id) })),

      addInteraction: (i) => set((s) => ({ interactions: [...s.interactions, i] })),

      addSentLetter: (l) => set((s) => ({ sentLetters: [...s.sentLetters, l] })),
      updateLetterStatus: (id, status) => set((s) => ({
        sentLetters: s.sentLetters.map((l) => l.id === id ? { ...l, status } : l)
      })),

      addSettlement: (settlement) => set((s) => ({ settlements: [...s.settlements, settlement] })),
      updateInstallment: (settlementId, installmentNumber, updates) => set((s) => ({
        settlements: s.settlements.map((settlement) =>
          settlement.id === settlementId
            ? {
                ...settlement,
                installmentsTracker: settlement.installmentsTracker.map((inst) =>
                  inst.installmentNumber === installmentNumber ? { ...inst, ...updates } : inst
                )
              }
            : settlement
        )
      })),

      addTask: (t) => set((s) => ({ tasks: [...s.tasks, t] })),
      updateTask: (id, updates) => set((s) => ({
        tasks: s.tasks.map((t) => t.id === id ? { ...t, ...updates } : t)
      })),
      deleteTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),

      addProject: (p) => set((s) => ({ projects: [...s.projects, p] })),
      updateProject: (id, updates) => set((s) => ({
        projects: s.projects.map((p) => p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p)
      })),

      setActivePage: (page) => set({ activePage: page }),
      setSelectedCase: (id) => set({ selectedCaseId: id }),
      setSelectedOwner: (id) => set({ selectedOwnerId: id }),
    }),
    {
      name: 'crm-legal-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
```

---
## src/index.css
```
@import url('https://fonts.googleapis.com/css2?family=Rubik:wght@300;400;500;600;700;800&family=Assistant:wght@300;400;600;700&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    /* === Dark Matte Gold — ליבן קובי ושות' === */
    --gold:          #B8962E;
    --gold-light:    #C9A84C;
    --gold-bright:   #D4AF37;
    --gold-dim:      #7A6220;
    --gold-pale:     #EDD898;

    --bg-base:       #0F0D0A;
    --bg-surface:    #1A1713;
    --bg-elevated:   #231F19;
    --bg-card:       rgba(35, 31, 25, 0.88);

    --border:        rgba(184, 150, 46, 0.16);
    --border-strong: rgba(184, 150, 46, 0.34);

    --text-primary:  #EDE8DF;
    --text-secondary:#A89070;
    --text-muted:    #5A4E3A;

    /* Status — matte / desaturated */
    --emerald: #2D9B6F;
    --amber:   #C4870E;
    --rose:    #C43A3A;
    --sky:     #3A8FB5;
    --violet:  #7A5FAF;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  html { direction: rtl; }

  body {
    font-family: 'Rubik', 'Assistant', sans-serif;
    background-color: var(--bg-base);
    color: var(--text-primary);
    font-size: 15px;
    line-height: 1.7;
    -webkit-font-smoothing: antialiased;
    background-image: radial-gradient(circle, rgba(184,150,46,0.055) 1px, transparent 1px);
    background-size: 28px 28px;
  }

  ::-webkit-scrollbar { width: 5px; height: 5px; }
  ::-webkit-scrollbar-track { background: var(--bg-surface); }
  ::-webkit-scrollbar-thumb { background: rgba(184,150,46,0.28); border-radius: 4px; }
  ::-webkit-scrollbar-thumb:hover { background: var(--gold); }
}

@layer components {

  /* ── GLASS CARD ── */
  .glass-card {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: 14px;
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    transition: all 0.22s ease;
    position: relative;
    overflow: hidden;
  }
  .glass-card::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 14px;
    background: linear-gradient(140deg, rgba(184,150,46,0.04) 0%, transparent 55%);
    pointer-events: none;
  }
  .glass-card:hover {
    border-color: var(--border-strong);
    box-shadow: 0 8px 32px rgba(0,0,0,0.5), 0 0 0 1px rgba(184,150,46,0.18), inset 0 1px 0 rgba(255,255,255,0.03);
    transform: translateY(-1px);
  }

  /* ── STAT CARD ── */
  .stat-card {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: 14px;
    backdrop-filter: blur(18px);
    transition: all 0.22s ease;
    position: relative;
    overflow: hidden;
  }
  .stat-card::after {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 2px;
    background: linear-gradient(90deg, var(--gold-dim), var(--gold-bright), var(--gold-dim));
    opacity: 0;
    transition: opacity 0.22s;
  }
  .stat-card:hover::after { opacity: 1; }
  .stat-card:hover {
    border-color: var(--border-strong);
    box-shadow: 0 8px 32px rgba(0,0,0,0.45);
    transform: translateY(-1px);
  }

  /* ── BUTTONS ── */
  .btn-primary {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 9px 18px;
    border-radius: 9px;
    font-weight: 500;
    font-size: 14px;
    color: #0F0D0A;
    background: var(--gold-light);
    box-shadow: 0 0 0 1px rgba(184,150,46,0.5), 0 3px 10px rgba(184,150,46,0.25);
    transition: all 0.2s ease;
    border: none;
    cursor: pointer;
    white-space: nowrap;
  }
  .btn-primary:hover {
    background: var(--gold-bright);
    box-shadow: 0 0 0 1px rgba(212,175,55,0.65), 0 6px 18px rgba(184,150,46,0.35);
    transform: translateY(-1px);
  }
  .btn-primary:active { transform: translateY(0); }

  .btn-secondary {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 9px 18px;
    border-radius: 9px;
    font-weight: 500;
    font-size: 14px;
    color: var(--text-secondary);
    background: rgba(255,255,255,0.03);
    border: 1px solid var(--border);
    transition: all 0.2s ease;
    cursor: pointer;
    white-space: nowrap;
  }
  .btn-secondary:hover {
    color: var(--text-primary);
    border-color: var(--border-strong);
    background: rgba(184,150,46,0.06);
  }

  .btn-emerald {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 9px 18px;
    border-radius: 9px;
    font-weight: 500;
    font-size: 14px;
    color: #EDE8DF;
    background: #1F6B4A;
    box-shadow: 0 0 0 1px rgba(45,155,111,0.35), 0 3px 10px rgba(45,155,111,0.2);
    transition: all 0.2s ease;
    border: none;
    cursor: pointer;
    white-space: nowrap;
  }
  .btn-emerald:hover {
    background: #24845A;
    transform: translateY(-1px);
  }

  .btn-rose {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 9px 18px;
    border-radius: 9px;
    font-weight: 500;
    font-size: 14px;
    color: #EDE8DF;
    background: #8B2828;
    box-shadow: 0 0 0 1px rgba(196,58,58,0.35), 0 3px 10px rgba(196,58,58,0.2);
    transition: all 0.2s ease;
    border: none;
    cursor: pointer;
  }
  .btn-rose:hover { background: #A83030; transform: translateY(-1px); }

  /* kept as alias */
  .btn-gold { @apply btn-primary; }

  /* ── INPUT ── */
  .input-field {
    width: 100%;
    padding: 10px 14px;
    border-radius: 9px;
    font-size: 14px;
    font-family: inherit;
    color: var(--text-primary);
    background: rgba(255,255,255,0.025);
    border: 1px solid var(--border);
    outline: none;
    transition: all 0.2s ease;
  }
  .input-field::placeholder { color: var(--text-muted); }
  .input-field:focus {
    border-color: rgba(184,150,46,0.55);
    background: rgba(184,150,46,0.04);
    box-shadow: 0 0 0 3px rgba(184,150,46,0.1);
  }
  select.input-field option { background: #231F19; color: #EDE8DF; }

  /* ── STATUS BADGES ── */
  .status-badge {
    display: inline-flex;
    align-items: center;
    padding: 3px 10px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.01em;
  }
  .status-open      { background: rgba(58,143,181,0.12); color: #7EC8E3; border: 1px solid rgba(58,143,181,0.25); }
  .status-settlement{ background: rgba(45,155,111,0.12); color: #6EBF9A; border: 1px solid rgba(45,155,111,0.25); }
  .status-court     { background: rgba(196,135,14,0.12); color: #E0B050; border: 1px solid rgba(196,135,14,0.25); }
  .status-closed    { background: rgba(90,78,58,0.18);   color: #A89070; border: 1px solid rgba(90,78,58,0.3);   }
  .status-signed    { background: rgba(45,155,111,0.12); color: #6EBF9A; border: 1px solid rgba(45,155,111,0.25); }
  .status-pending   { background: rgba(196,135,14,0.12); color: #E0B050; border: 1px solid rgba(196,135,14,0.25); }
  .status-overdue   { background: rgba(196,58,58,0.12);  color: #E08888; border: 1px solid rgba(196,58,58,0.25);  }
  .status-gold      { background: rgba(184,150,46,0.14); color: #C9A84C; border: 1px solid rgba(184,150,46,0.3);  }

  /* ── DATA TABLE ── */
  .data-table { width: 100%; border-collapse: collapse; }
  .data-table th {
    text-align: start;
    padding: 12px 16px;
    font-size: 11px;
    font-weight: 600;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    background: rgba(255,255,255,0.015);
    border-bottom: 1px solid var(--border);
  }
  .data-table td {
    padding: 13px 16px;
    font-size: 14px;
    color: var(--text-secondary);
    border-bottom: 1px solid rgba(184,150,46,0.07);
    transition: all 0.15s ease;
  }
  .data-table tr:hover td {
    background: rgba(184,150,46,0.04);
    color: var(--text-primary);
  }
  .data-table tr:last-child td { border-bottom: none; }

  /* ── SIDEBAR ITEMS ── */
  .sidebar-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 12px;
    border-radius: 9px;
    font-size: 14px;
    font-weight: 400;
    color: var(--text-muted);
    transition: all 0.18s ease;
    cursor: pointer;
    border: 1px solid transparent;
    background: transparent;
    width: 100%;
    text-align: start;
  }
  .sidebar-item:hover {
    color: var(--text-secondary);
    background: rgba(255,255,255,0.035);
  }
  .sidebar-item.active {
    color: var(--gold-pale);
    background: rgba(184,150,46,0.1);
    border-color: rgba(184,150,46,0.22);
    font-weight: 500;
  }
  .sidebar-item.active svg { color: var(--gold-light); }

  /* ── PAGE LAYOUT ── */
  .page-title    { font-size: 22px; font-weight: 700; color: var(--text-primary); line-height: 1.3; }
  .page-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }

  /* ── SECTION LABEL ── */
  .section-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    padding: 0 12px;
    margin: 16px 0 6px;
  }

  /* ── MODAL ── */
  .modal-overlay {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: rgba(8,6,4,0.88);
    backdrop-filter: blur(8px);
  }
  .modal-panel {
    background: rgba(28,24,18,0.97);
    border: 1px solid var(--border-strong);
    border-radius: 16px;
    padding: 28px;
    width: 100%;
    max-height: 90vh;
    overflow-y: auto;
    backdrop-filter: blur(20px);
    box-shadow: 0 24px 80px rgba(0,0,0,0.65), 0 0 0 1px rgba(184,150,46,0.12);
  }

  /* ── BRAND DIVIDER ── */
  .brand-divider {
    height: 1px;
    background: linear-gradient(90deg, transparent, var(--gold-dim), transparent);
    opacity: 0.5;
    margin: 8px 0;
  }
}
```

---
## src/App.tsx
```
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Layout } from '@/components/layout/Layout';
import { useAppStore } from '@/store';
import { Dashboard } from '@/pages/Dashboard';
import { OwnersPage } from '@/pages/OwnersPage';
import { CasesPage } from '@/pages/CasesPage';
import { TasksPage } from '@/pages/TasksPage';
import { LettersPage } from '@/pages/LettersPage';
import { ImportPage } from '@/pages/ImportPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { CaseDetailPage } from '@/pages/CaseDetailPage';
import { OwnerDetailPage } from '@/pages/OwnerDetailPage';

const queryClient = new QueryClient();

function AppContent() {
  const activePage = useAppStore((s) => s.activePage);

  const pages: Record<string, React.ReactNode> = {
    dashboard: <Dashboard />,
    owners: <OwnersPage />,
    cases: <CasesPage />,
    caseDetail: <CaseDetailPage />,
    ownerDetail: <OwnerDetailPage />,
    tasks: <TasksPage />,
    letters: <LettersPage />,
    settlements: <div className="glass-card p-8 text-center text-slate-400">לוח סילוקין - בפיתוח</div>,
    reports: <ReportsPage />,
    import: <ImportPage />,
    settings: <div className="glass-card p-8 text-center text-slate-400">הגדרות - בפיתוח</div>,
  };

  return (
    <Layout>
      {pages[activePage] ?? <Dashboard />}
    </Layout>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  );
}
```

---
## src/components/layout/Sidebar.tsx
```
import { useAppStore } from '@/store';
import {
  LayoutDashboard, Users, Scale, CalendarDays, FileText,
  BarChart3, Upload, Settings, FolderOpen
} from 'lucide-react';

function KMark({ size = 38 }: { size?: number }) {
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

const G = '#B8962E';  /* gold */
const GL = '#C9A84C'; /* gold light */
const GD = '#7A6220'; /* gold dim */
const B = 'rgba(184,150,46,';

const navGroups = [
  { label: 'ראשי',   items: [{ id: 'dashboard', label: 'דשבורד',           icon: LayoutDashboard }] },
  { label: 'ניהול',  items: [
      { id: 'owners',      label: 'בעלי דירות',    icon: Users },
      { id: 'cases',       label: 'תיקים משפטיים', icon: Scale },
      { id: 'settlements', label: 'לוח סילוקין',   icon: FolderOpen },
  ]},
  { label: 'פעולות', items: [
      { id: 'tasks',   label: 'משימות ולוח שנה', icon: CalendarDays },
      { id: 'letters', label: 'מכתבי התראה',     icon: FileText },
      { id: 'import',  label: 'יבוא אקסל',       icon: Upload },
  ]},
  { label: 'דוחות',  items: [{ id: 'reports', label: 'דוחות וניתוח', icon: BarChart3 }] },
];

export function Sidebar() {
  const { activePage, setActivePage, propertyOwners, cases } = useAppStore();
  const signedPct = propertyOwners.length > 0
    ? Math.round((propertyOwners.filter(o => o.agreementSigned).length / propertyOwners.length) * 100)
    : 0;

  return (
    <aside
      className="w-64 h-screen flex flex-col fixed end-0 top-0 z-50"
      style={{ background: '#111009', borderInlineStart: `1px solid ${B}0.16)` }}
    >
      {/* Logo */}
      <div className="px-5 pt-5 pb-4" style={{ borderBottom: `1px solid ${B}0.14)` }}>
        <div className="flex items-center gap-3">
          <KMark size={40} />
          <div className="min-w-0">
            <div className="text-[15px] font-bold leading-snug" style={{ color: '#D4B96A', letterSpacing: '-0.01em' }}>
              ליבן קובי ושות'
            </div>
            <div className="text-[11px] mt-0.5" style={{ color: '#A89070', letterSpacing: '0.02em' }}>
              עורכי דין ונוטריון
            </div>
          </div>
        </div>
        <div className="mt-3" style={{ height: '1px', background: `linear-gradient(90deg, transparent, ${GD}, transparent)` }} />
      </div>

      {/* Quick stats */}
      <div className="mx-3 mt-3 mb-1 rounded-xl p-3" style={{ background: `${B}0.07)`, border: `1px solid ${B}0.16)` }}>
        <div className="flex justify-between text-center">
          <div>
            <div className="text-lg font-bold" style={{ color: GL }}>{cases.length}</div>
            <div className="text-[10px]" style={{ color: '#5A4E3A' }}>תיקים</div>
          </div>
          <div className="w-px" style={{ background: `${B}0.15)` }} />
          <div>
            <div className="text-lg font-bold" style={{ color: GL }}>{propertyOwners.length}</div>
            <div className="text-[10px]" style={{ color: '#5A4E3A' }}>בעלים</div>
          </div>
          <div className="w-px" style={{ background: `${B}0.15)` }} />
          <div>
            <div className="text-lg font-bold text-emerald-400">{signedPct}%</div>
            <div className="text-[10px]" style={{ color: '#5A4E3A' }}>חתמו</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5">
        {navGroups.map((group) => (
          <div key={group.label}>
            <div className="section-label">{group.label}</div>
            {group.items.map(({ id, label, icon: Icon }) => {
              const isActive = activePage === id
                || (id === 'cases'  && activePage === 'caseDetail')
                || (id === 'owners' && activePage === 'ownerDetail');
              return (
                <button
                  key={id}
                  onClick={() => setActivePage(id)}
                  className={`sidebar-item ${isActive ? 'active' : ''}`}
                >
                  <Icon size={16} strokeWidth={isActive ? 2.5 : 1.8} />
                  <span>{label}</span>
                  {isActive && <div className="me-auto w-1.5 h-1.5 rounded-full" style={{ background: GL }} />}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom */}
      <div className="p-3" style={{ borderTop: `1px solid ${B}0.14)` }}>
        <button onClick={() => setActivePage('settings')} className="sidebar-item w-full">
          <Settings size={16} strokeWidth={1.8} />
          <span>הגדרות</span>
        </button>
        <div className="mt-2 px-3 py-2 rounded-lg text-center" style={{ background: `${B}0.06)`, border: `1px solid ${B}0.13)` }}>
          <div className="text-[10px]" style={{ color: GL }}>מערכת פעילה</div>
          <div className="text-[10px] mt-0.5" style={{ color: '#5A4E3A' }}>v1.0.0</div>
        </div>
      </div>
    </aside>
  );
}
```

---
## src/components/layout/TopBar.tsx
```
import { Bell, Search, ChevronDown } from 'lucide-react';
import { useAppStore } from '@/store';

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
  const { title, subtitle } = pageTitles[activePage] || { title: '', subtitle: '' };

  return (
    <header
      className="h-16 fixed top-0 end-64 start-0 z-40 flex items-center justify-between px-6"
      style={{
        background: 'rgba(13,11,8,0.85)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(184,150,46,0.14)',
      }}
    >
      <div>
        <h1 className="text-base font-semibold leading-tight" style={{ color: '#F5EFE8' }}>{title}</h1>
        <p className="text-[11px] mt-0.5" style={{ color: '#6B5A4E' }}>{subtitle}</p>
      </div>

      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="relative">
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2" style={{ color: '#6B5A4E' }} />
          <input
            type="text"
            placeholder="חיפוש מהיר..."
            className="input-field ps-9 h-9 text-sm w-52"
            style={{ borderRadius: '20px' }}
          />
        </div>

        {/* Notification */}
        <button
          className="relative p-2 rounded-xl transition-all"
          style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(184,150,46,0.14)' }}
        >
          <Bell size={16} style={{ color: '#B8A898' }} />
          <span
            className="absolute top-1.5 end-1.5 w-2 h-2 rounded-full"
            style={{ background: '#9B2020' }}
          />
        </button>

        {/* User avatar */}
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl cursor-pointer transition-all"
          style={{
            background: 'rgba(184,150,46,0.07)',
            border: '1px solid rgba(184,150,46,0.18)',
          }}
        >
          <div
            className="w-6 h-6 rounded-lg flex items-center justify-center text-white text-[10px] font-bold"
            style={{ background: 'linear-gradient(135deg, #7A6220, #C9A84C)' }}
          >
            מ
          </div>
          <span className="text-sm" style={{ color: '#C9A84C' }}>מיכל</span>
          <ChevronDown size={13} style={{ color: '#6B5A4E' }} />
        </div>
      </div>
    </header>
  );
}
```

---
## src/components/layout/Layout.tsx
```
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-base)' }}>
      <Sidebar />
      <TopBar />
      <main className="me-64 pt-16 min-h-screen">
        <div className="p-6 max-w-7xl">
          {children}
        </div>
      </main>
    </div>
  );
}
```

---
## src/lib/utils.ts
```
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function formatDate(dateString: string): string {
  try {
    return format(new Date(dateString), 'dd/MM/yyyy', { locale: he });
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString: string): string {
  try {
    return format(new Date(dateString), 'dd/MM/yyyy HH:mm', { locale: he });
  } catch {
    return dateString;
  }
}

export function getDebtAgingCategory(openedDate: string): string {
  const days = Math.floor((Date.now() - new Date(openedDate).getTime()) / (1000 * 60 * 60 * 24));
  if (days <= 30) return 'שוטף';
  if (days <= 60) return '30-60 יום';
  if (days <= 90) return '60-90 יום';
  return 'מעל 90 יום';
}

export function getDebtAgingDays(openedDate: string): number {
  return Math.floor((Date.now() - new Date(openedDate).getTime()) / (1000 * 60 * 60 * 24));
}
```

---
## src/lib/interest.ts
```
import BigNumber from 'bignumber.js';

BigNumber.config({ DECIMAL_PLACES: 2, ROUNDING_MODE: BigNumber.ROUND_HALF_UP });

export function calculateLegalInterest(
  principal: number,
  annualRatePercent: number,
  startDate: Date,
  endDate: Date = new Date()
): { interest: number; total: number; days: number } {
  const p = new BigNumber(principal);
  const rate = new BigNumber(annualRatePercent).dividedBy(100);
  const msPerDay = new BigNumber(1000 * 60 * 60 * 24);
  const days = new BigNumber(endDate.getTime() - startDate.getTime()).dividedBy(msPerDay).integerValue();
  const dailyRate = rate.dividedBy(365);
  const interest = p.multipliedBy(dailyRate).multipliedBy(days);
  return {
    interest: interest.toNumber(),
    total: p.plus(interest).toNumber(),
    days: days.toNumber(),
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('he-IL', {
    style: 'currency',
    currency: 'ILS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('he-IL').format(num);
}
```

---
## src/lib/validators.ts
```
export function validateIsraeliId(id: string): boolean {
  const cleaned = id.replace(/\D/g, '');
  if (cleaned.length !== 9) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let digit = parseInt(cleaned[i]) * ((i % 2) + 1);
    if (digit > 9) digit -= 9;
    sum += digit;
  }
  return sum % 10 === 0;
}

export function validateIsraeliCompanyNumber(num: string): boolean {
  const cleaned = num.replace(/\D/g, '');
  if (cleaned.length !== 9) return false;
  const digits = cleaned.split('').map(Number);
  if (digits[0] !== 5 && digits[0] !== 6) return false;
  let sum = 0;
  for (let i = 0; i < 8; i++) {
    let d = digits[i] * ((i % 2 === 0) ? 1 : 2);
    if (d > 9) d -= 9;
    sum += d;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return checkDigit === digits[8];
}

export function validateIsraeliIdOrCompany(value: string): boolean {
  return validateIsraeliId(value) || validateIsraeliCompanyNumber(value);
}

export function validateIsraeliPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-()]/g, '');
  return /^0(5[0-9]|[2-9][0-9])\d{7}$/.test(cleaned);
}

export function formatPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  return phone;
}
```

---
## src/pages/Dashboard.tsx
```
import { useAppStore } from '@/store';
import { formatCurrency } from '@/lib/interest';
import { Users, Scale, TrendingUp, AlertTriangle, CheckCircle, Clock, ArrowUpRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: 'rgba(13,17,32,0.95)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', color: '#f8fafc' }}>
        <p style={{ color: '#94a3b8', marginBottom: '4px', fontSize: '11px' }}>{label}</p>
        {payload.map((p: any, i: number) => (
          <p key={i} style={{ color: p.fill || '#6366f1' }}>{p.value}</p>
        ))}
      </div>
    );
  }
  return null;
};

export function Dashboard() {
  const { cases, propertyOwners, tasks } = useAppStore();

  const openCases = cases.filter(c => c.status === 'פתוח').length;
  const totalDebt = cases.reduce((s, c) => s + c.currentBalance, 0);
  const signedOwners = propertyOwners.filter(o => o.agreementSigned).length;
  const pendingTasks = tasks.filter(t => t.status === 'ממתין').length;
  const signPct = propertyOwners.length > 0 ? Math.round((signedOwners / propertyOwners.length) * 100) : 0;

  const stats = [
    {
      label: 'סה"כ תיקים',
      value: cases.length,
      icon: Scale,
      trend: null,
      iconBg: 'rgba(99,102,241,0.12)',
      iconColor: '#818cf8',
    },
    {
      label: 'תיקים פתוחים',
      value: openCases,
      icon: AlertTriangle,
      trend: null,
      iconBg: 'rgba(245,158,11,0.1)',
      iconColor: '#fcd34d',
    },
    {
      label: 'יתרת חוב כוללת',
      value: formatCurrency(totalDebt),
      icon: TrendingUp,
      trend: null,
      iconBg: 'rgba(244,63,94,0.1)',
      iconColor: '#fda4af',
    },
    {
      label: 'בעלי דירות',
      value: propertyOwners.length,
      icon: Users,
      trend: null,
      iconBg: 'rgba(56,189,248,0.1)',
      iconColor: '#7dd3fc',
    },
    {
      label: 'חתמו על הסכם',
      value: `${signedOwners} (${signPct}%)`,
      icon: CheckCircle,
      trend: signPct,
      iconBg: 'rgba(16,185,129,0.1)',
      iconColor: '#6ee7b7',
    },
    {
      label: 'משימות ממתינות',
      value: pendingTasks,
      icon: Clock,
      trend: null,
      iconBg: 'rgba(139,92,246,0.1)',
      iconColor: '#c4b5fd',
    },
  ];

  const caseStatusData = [
    { name: 'פתוח', value: cases.filter(c => c.status === 'פתוח').length, fill: '#3A8FB5' },
    { name: 'הסדר', value: cases.filter(c => c.status === 'הסדר').length, fill: '#10b981' },
    { name: 'בית משפט', value: cases.filter(c => c.status === 'בית משפט').length, fill: '#f59e0b' },
    { name: 'סגור', value: cases.filter(c => c.status === 'סגור').length, fill: '#64748b' },
  ].filter(d => d.value > 0);

  const signatureData = [
    { name: 'חתמו', value: signedOwners },
    { name: 'לא חתמו', value: Math.max(0, propertyOwners.length - signedOwners) },
  ];

  const floorData = propertyOwners.reduce((acc: Record<string, number>, o) => {
    const floor = o.floor || 'לא ידוע';
    acc[floor] = (acc[floor] || 0) + 1;
    return acc;
  }, {});
  const floorChartData = Object.entries(floorData).slice(0, 8).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="page-title">שלום, מיכל 👋</h2>
            <p className="page-subtitle">הנה מה שקורה במערכת שלך היום</p>
          </div>
          <div className="text-end">
            <p className="text-xs text-slate-500">{new Date().toLocaleDateString('he-IL', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map(({ label, value, icon: Icon, iconBg, iconColor, trend }) => (
          <div key={label} className="stat-card p-5 cursor-default">
            <div className="flex items-start justify-between mb-4">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: iconBg }}
              >
                <Icon size={18} style={{ color: iconColor }} />
              </div>
              {trend !== null && trend > 0 && (
                <div className="flex items-center gap-1 text-emerald-400 text-xs font-medium">
                  <ArrowUpRight size={13} />
                  {trend}%
                </div>
              )}
            </div>
            <p className="text-[13px] text-slate-400 mb-1">{label}</p>
            <p className="text-2xl font-bold text-white tracking-tight">{value}</p>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Signature progress */}
        <div className="glass-card p-5 lg:col-span-1">
          <h3 className="text-sm font-semibold text-white mb-1">התקדמות חתימות</h3>
          <p className="text-xs text-slate-500 mb-4">{signedOwners} מתוך {propertyOwners.length} בעלים חתמו</p>
          {propertyOwners.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={signatureData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} startAngle={90} endAngle={-270} paddingAngle={2} dataKey="value">
                    <Cell fill="#10b981" />
                    <Cell fill="rgba(255,255,255,0.05)" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="text-center -mt-4">
                <span className="text-3xl font-bold text-emerald-400">{signPct}%</span>
                <p className="text-xs text-slate-500 mt-0.5">השלמת חתימות</p>
              </div>
            </>
          ) : (
            <div className="h-40 flex items-center justify-center text-slate-600 text-sm">אין נתונים</div>
          )}
        </div>

        {/* Cases status */}
        <div className="glass-card p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-white mb-4">התפלגות תיקים לפי סטטוס</h3>
          {cases.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={caseStatusData} barSize={40}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(184,150,46,0.08)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12, fontFamily: 'Rubik' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {caseStatusData.map((entry, index) => (
                    <Cell key={index} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex flex-col items-center justify-center text-slate-600 text-sm gap-2">
              <Scale size={32} className="text-slate-700" />
              <p>אין תיקים. הוסף תיק חדש להצגת גרף</p>
            </div>
          )}
        </div>
      </div>

      {/* Floor distribution */}
      {floorChartData.length > 0 && (
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-white mb-4">התפלגות דירות לפי קומה</h3>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={floorChartData} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(184,150,46,0.08)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" fill="#B8962E" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Recent cases */}
      <div className="glass-card overflow-hidden">
        <div className="p-5" style={{ borderBottom: '1px solid rgba(99,102,241,0.08)' }}>
          <h3 className="text-sm font-semibold text-white">תיקים אחרונים</h3>
        </div>
        {cases.length === 0 ? (
          <div className="text-center py-12 text-slate-600 text-sm">
            <Scale size={36} className="mx-auto text-slate-700 mb-3" />
            אין תיקים במערכת. הוסף תיק חדש או יבא מאקסל.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr>
                <th>מספר תיק</th><th>שם חייב</th><th>ת.ז</th><th>יתרת חוב</th><th>סטטוס</th>
              </tr></thead>
              <tbody>
                {cases.slice(0, 5).map(c => (
                  <tr key={c.id}>
                    <td><span dir="ltr" style={{ color: '#C9A84C', fontWeight: 500 }}>{c.internalCaseNumber}</span></td>
                    <td className="font-medium text-white">{c.debtorName}</td>
                    <td><span dir="ltr" className="text-slate-500">{c.debtorId}</span></td>
                    <td><span className="font-semibold" style={{ color: '#fda4af' }}>{formatCurrency(c.currentBalance)}</span></td>
                    <td><span className={`status-badge ${c.status === 'פתוח' ? 'status-open' : c.status === 'הסדר' ? 'status-settlement' : c.status === 'בית משפט' ? 'status-court' : 'status-closed'}`}>{c.status}</span></td>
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
```

---
## src/pages/OwnersPage.tsx
```
import { useState } from 'react';
import { useAppStore } from '@/store';
import { Search, Phone, CheckCircle, XCircle, Trash2, FileText } from 'lucide-react';

export function OwnersPage() {
  const { propertyOwners, deleteOwner, setSelectedOwner, setActivePage } = useAppStore();
  const [search, setSearch] = useState('');

  const filtered = propertyOwners.filter((o) =>
    o.fullName?.toLowerCase().includes(search.toLowerCase()) ||
    o.idNumber?.includes(search) ||
    o.phone?.includes(search)
  );

  const signed = propertyOwners.filter((o) => o.agreementSigned).length;
  const pct = propertyOwners.length > 0 ? Math.round((signed / propertyOwners.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="page-title">בעלי דירות</h2>
          <p className="page-subtitle">{propertyOwners.length} בעלים • {signed} חתמו ({pct}%)</p>
        </div>
      </div>

      {propertyOwners.length > 0 && (
        <div className="glass-card p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-300">התקדמות חתימות</span>
            <span className="text-sm font-semibold text-emerald-400">{pct}%</span>
          </div>
          <div className="w-full h-2 bg-[#1e2d45] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #9B2020, #C4A882)' }}
            />
          </div>
        </div>
      )}

      <div className="relative">
        <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="חיפוש לפי שם, ת.ז, טלפון..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input-field ps-9"
        />
      </div>

      <div className="glass-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-sm">
            {propertyOwners.length === 0 ? 'יבא בעלי דירות מאקסל דרך עמוד יבוא אקסל' : 'לא נמצאו תוצאות'}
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
                    onClick={() => { setSelectedOwner(owner.id); setActivePage('ownerDetail'); }}
                  >
                    <td className="text-slate-400">{owner.serialNumber}</td>
                    <td className="font-medium text-white">{owner.fullName || '—'}</td>
                    <td><span dir="ltr">{owner.idNumber || '—'}</span></td>
                    <td onClick={(e) => e.stopPropagation()}>
                      {owner.phone ? (
                        <a href={`tel:${owner.phone}`} className="flex items-center gap-1 text-blue-400 hover:text-blue-300">
                          <Phone size={13} />
                          <span dir="ltr">{owner.phone}</span>
                        </a>
                      ) : '—'}
                    </td>
                    <td>{owner.floor || '—'}</td>
                    <td>{owner.area ? `${owner.area} מ"ר` : '—'}</td>
                    <td>
                      {owner.agreementSigned
                        ? <CheckCircle size={16} className="text-emerald-400" />
                        : <XCircle size={16} className="text-slate-600" />}
                    </td>
                    <td>
                      {owner.fullSignature
                        ? <CheckCircle size={16} className="text-emerald-400" />
                        : <XCircle size={16} className="text-slate-600" />}
                    </td>
                    <td className="text-slate-400 text-xs">{owner.signingAttorney || '—'}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => { setSelectedOwner(owner.id); setActivePage('ownerDetail'); }}
                          className="p-1.5 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                          title="פתח פרופיל"
                        >
                          <FileText size={14} />
                        </button>
                        <button
                          onClick={() => deleteOwner(owner.id)}
                          className="p-1.5 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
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
```

---
## src/pages/OwnerDetailPage.tsx
```
import { useState } from 'react';
import { useAppStore } from '@/store';
import { generateId } from '@/lib/utils';
import {
  ArrowRight, Phone, Mail, MessageCircle, MessageSquare, FileText,
  Edit3, Save, X, User, Home, FileCheck, Clock, CheckCircle, XCircle,
  ChevronDown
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
        <p className="text-slate-400">בעל הדירה לא נמצא</p>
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
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-[#1a2438] transition-colors mt-1"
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
              <span className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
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
          <p className="text-xs text-slate-500 mb-1">ת.ז</p>
          <p className="font-mono text-white" dir="ltr">{owner.idNumber || '—'}</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-xs text-slate-500 mb-1">קשר אחרון</p>
          <p className="text-white text-sm">{formatDate(owner.lastContactDate)}</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-xs text-slate-500 mb-1">פעולות תיעוד</p>
          <p className="font-bold" style={{ color: '#C9A84C' }}>{ownerInteractions.length}</p>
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
            style={tab === key ? { background: '#B8962E', color: '#0F0D0A' } : { color: '#A89070' }}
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
            <p className="text-sm font-semibold text-slate-300">תיעוד פעולה חדשה</p>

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
                        : 'border-transparent bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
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
              <div className="glass-card p-8 text-center text-slate-500 text-sm">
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
                        <span className="text-xs font-semibold text-slate-300">{interaction.actionType}</span>
                        <span className="text-xs text-slate-500 flex-shrink-0">{formatDateTime(interaction.timestamp)}</span>
                      </div>
                      <p className="text-sm text-slate-200 leading-relaxed">{interaction.content}</p>
                      {interaction.outcome && (
                        <p className="mt-1.5 text-xs text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-md inline-block">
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
            <p className="text-sm font-semibold text-slate-300">פרטים אישיים ונכסים</p>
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
                  <label className="text-xs text-slate-500 block mb-1">{label}</label>
                  {isEditing && editData ? (
                    <input
                      value={(editData[field] as string) ?? ''}
                      onChange={(e) => setEditData({ ...editData, [field]: e.target.value })}
                      className="input-field"
                      dir={isLtr ? 'ltr' : 'rtl'}
                    />
                  ) : (
                    <p className="text-sm text-white py-2 px-3 rounded-lg" dir={isLtr ? 'ltr' : 'rtl'}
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
                  <label className="text-xs text-slate-500 block mb-1">{label}</label>
                  {isEditing && editData ? (
                    <input
                      value={(editData[field] as string) ?? ''}
                      onChange={(e) => setEditData({ ...editData, [field]: e.target.value })}
                      className="input-field"
                      dir={isLtr ? 'ltr' : 'rtl'}
                    />
                  ) : (
                    <p className="text-sm text-white py-2 px-3 rounded-lg" dir={isLtr ? 'ltr' : 'rtl'}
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
                <label className="text-xs text-slate-500 block mb-1">סטטוס חתימה</label>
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
                  <p className="text-sm text-white py-2 px-3 rounded-lg"
                    style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(99,102,241,0.08)' }}>
                    {owner.signatureStatus}
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">תאריך חתימה</label>
                {isEditing && editData ? (
                  <input
                    type="date"
                    value={editData.signingDate ?? ''}
                    onChange={(e) => setEditData({ ...editData, signingDate: e.target.value })}
                    className="input-field"
                  />
                ) : (
                  <p className="text-sm text-white py-2 px-3 rounded-lg"
                    style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(99,102,241,0.08)' }}>
                    {formatDate(owner.signingDate)}
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">הסכם חתום</label>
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
                      ? <><CheckCircle size={15} className="text-emerald-400" /><span className="text-sm text-emerald-400">כן</span></>
                      : <><XCircle size={15} className="text-slate-500" /><span className="text-sm text-slate-400">לא</span></>}
                  </div>
                )}
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">חתימה מלאה</label>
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
                      ? <><CheckCircle size={15} className="text-emerald-400" /><span className="text-sm text-emerald-400">כן</span></>
                      : <><XCircle size={15} className="text-slate-500" /><span className="text-sm text-slate-400">לא</span></>}
                  </div>
                )}
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">עו"ד מחתים</label>
                {isEditing && editData ? (
                  <input
                    value={editData.signingAttorney ?? ''}
                    onChange={(e) => setEditData({ ...editData, signingAttorney: e.target.value })}
                    className="input-field"
                  />
                ) : (
                  <p className="text-sm text-white py-2 px-3 rounded-lg"
                    style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(99,102,241,0.08)' }}>
                    {owner.signingAttorney || '—'}
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">מעקב הבא</label>
                {isEditing && editData ? (
                  <input
                    type="date"
                    value={editData.nextFollowUpDate ?? ''}
                    onChange={(e) => setEditData({ ...editData, nextFollowUpDate: e.target.value })}
                    className="input-field"
                  />
                ) : (
                  <p className="text-sm text-white py-2 px-3 rounded-lg"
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
              <label className="text-xs text-slate-500 block mb-1">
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
                <p className="text-sm text-white py-2 px-3 rounded-lg min-h-[40px]"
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
```

---
## src/pages/CasesPage.tsx
```
import { useState } from 'react';
import { useAppStore } from '@/store';
import { useForm } from 'react-hook-form';
import { formatCurrency } from '@/lib/interest';
import { generateId } from '@/lib/utils';
import { Plus, Search, X, Phone, FileText } from 'lucide-react';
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
  const { cases, addCase, deleteCase, addInteraction, setSelectedCase, setActivePage, settlements, interactions } = useAppStore();
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [quickLogCase, setQuickLogCase] = useState<string | null>(null);
  const [quickLogContent, setQuickLogContent] = useState('');

  const totalDebt = cases.reduce((s, c) => s + c.currentBalance, 0);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const casesNoRecentContact = cases.filter(c =>
    !interactions.some(i => i.caseId === c.id && i.timestamp >= thirtyDaysAgo)
  ).length;
  const thisMonthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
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

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="page-title">תיקים משפטיים</h2>
          <p className="page-subtitle">{cases.length} תיקים במערכת</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={16} />
          תיק חדש
        </button>
      </div>

      {/* Stats mini-cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="glass-card p-4 text-center">
          <p className="text-xs text-slate-500 mb-1">סה"כ חוב</p>
          <p className="text-lg font-bold text-rose-400">{formatCurrency(totalDebt)}</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-xs text-slate-500 mb-1">תיקים ללא קשר 30 יום</p>
          <p className="text-lg font-bold text-amber-400">{casesNoRecentContact}</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-xs text-slate-500 mb-1">גבייה החודש</p>
          <p className="text-lg font-bold text-emerald-400">{formatCurrency(collectedThisMonth)}</p>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
          <div className="glass-card p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-white">הוסף תיק חדש</h3>
              <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1a2438] transition-colors">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">מספר תיק פנימי *</label>
                  <input {...register('internalCaseNumber')} className="input-field" placeholder="TK-2024-001" />
                  {errors.internalCaseNumber && <p className="text-rose-400 text-xs mt-1">{errors.internalCaseNumber.message}</p>}
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">מספר תיק הוצל"פ</label>
                  <input {...register('executionOfficeCaseNumber')} className="input-field" />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">שם חייב *</label>
                  <input {...register('debtorName')} className="input-field" />
                  {errors.debtorName && <p className="text-rose-400 text-xs mt-1">{errors.debtorName.message}</p>}
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">ת.ז / ח.פ *</label>
                  <input {...register('debtorId')} className="input-field" dir="ltr" />
                  {errors.debtorId && <p className="text-rose-400 text-xs mt-1">{errors.debtorId.message}</p>}
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">שם נושה *</label>
                  <input {...register('creditorName')} className="input-field" />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">סטטוס</label>
                  <select {...register('status')} className="input-field">
                    <option value="פתוח">פתוח</option>
                    <option value="הסדר">הסדר</option>
                    <option value="בית משפט">בית משפט</option>
                    <option value="סגור">סגור</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">טלפון חייב</label>
                  <input {...register('debtorPhone')} className="input-field" dir="ltr" />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">אימייל חייב</label>
                  <input {...register('debtorEmail')} className="input-field" dir="ltr" />
                  {errors.debtorEmail && <p className="text-rose-400 text-xs mt-1">{errors.debtorEmail.message}</p>}
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">סכום חוב מקורי (₪)</label>
                  <input {...register('originalDebtAmount')} type="number" className="input-field" />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">יתרת חוב נוכחית (₪)</label>
                  <input {...register('currentBalance')} type="number" className="input-field" />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1.5">עיקולים והגבלות</label>
                <textarea {...register('restrictions')} className="input-field" rows={2} />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1.5">הערות</label>
                <textarea {...register('notes')} className="input-field" rows={2} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary">שמור תיק</button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">ביטול</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="relative">
        <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="חיפוש לפי שם, מספר תיק, ת.ז..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input-field ps-9"
        />
      </div>

      <div className="glass-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-sm">
            {cases.length === 0 ? 'אין תיקים. לחץ על "תיק חדש" להוספה.' : 'לא נמצאו תוצאות'}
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
                    <td dir="ltr" style={{ color: '#C9A84C', fontWeight: 500 }}>{c.internalCaseNumber}</td>
                    <td className="font-medium text-white">{c.debtorName}</td>
                    <td dir="ltr">{c.debtorId}</td>
                    <td>{c.creditorName}</td>
                    <td>{formatCurrency(c.originalDebtAmount)}</td>
                    <td className="font-semibold text-rose-400">{formatCurrency(c.currentBalance)}</td>
                    <td>
                      <span className={`status-badge ${
                        c.status === 'פתוח' ? 'status-open' :
                        c.status === 'הסדר' ? 'status-settlement' :
                        c.status === 'בית משפט' ? 'status-court' : 'status-closed'
                      }`}>{c.status}</span>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => { setSelectedCase(c.id); setActivePage('caseDetail'); }}
                          className="p-1.5 rounded text-slate-500 hover:text-yellow-500 hover:bg-yellow-500/10 transition-colors"
                          title="פתח תיק"
                        >
                          <FileText size={14} />
                        </button>
                        <button
                          onClick={() => deleteCase(c.id)}
                          className="p-1.5 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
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
```

---
## src/pages/CaseDetailPage.tsx
```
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
  'אימייל': 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
  'וואטסאפ': 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  'SMS': 'text-violet-400 bg-violet-500/10 border-violet-500/20',
  'מכתב התראה': 'text-amber-400 bg-amber-500/10 border-amber-500/20',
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
        <p className="text-slate-400">לא נבחר תיק</p>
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
        className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-indigo-400 transition-colors"
      >
        <ArrowRight size={15} />
        חזור לתיקים
      </button>

      {/* Header */}
      <div className="glass-card p-5">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-xl font-bold text-white">{caseData.debtorName}</h2>
              <span className={`status-badge ${
                caseData.status === 'פתוח' ? 'status-open' :
                caseData.status === 'הסדר' ? 'status-settlement' :
                caseData.status === 'בית משפט' ? 'status-court' : 'status-closed'
              }`}>{caseData.status}</span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-400">
              <span>ת.ז: <span dir="ltr" className="text-slate-300">{caseData.debtorId}</span></span>
              {caseData.debtorPhone && (
                <a href={`tel:${caseData.debtorPhone}`} className="flex items-center gap-1 text-sky-400 hover:text-sky-300 transition-colors">
                  <Phone size={13} /><span dir="ltr">{caseData.debtorPhone}</span>
                </a>
              )}
              {caseData.debtorEmail && (
                <a href={`mailto:${caseData.debtorEmail}`} className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 transition-colors">
                  <Mail size={13} /><span dir="ltr">{caseData.debtorEmail}</span>
                </a>
              )}
              <span>תיק: <span dir="ltr" className="text-amber-400">{caseData.internalCaseNumber}</span></span>
              {caseData.executionOfficeCaseNumber && (
                <span>הוצל"פ: <span dir="ltr" className="text-amber-400">{caseData.executionOfficeCaseNumber}</span></span>
              )}
            </div>
          </div>
          <div className="text-end">
            <p className="text-xs text-slate-500 mb-0.5">יתרת חוב</p>
            <p className="text-2xl font-bold" style={{ color: '#fda4af' }}>{formatCurrency(caseData.currentBalance)}</p>
            <p className="text-xs text-slate-600">מתוך {formatCurrency(caseData.originalDebtAmount)}</p>
          </div>
        </div>
        {caseData.originalDebtAmount > 0 && (
          <div className="mt-4">
            <div className="flex justify-between text-xs text-slate-500 mb-1.5">
              <span>נגבה: {formatCurrency(Math.max(0, collected))}</span>
              <span className="text-emerald-400">{collectedPct}%</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${collectedPct}%`, background: 'linear-gradient(90deg,#B8962E,#2D9B6F)' }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl w-fit" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(184,150,46,0.12)' }}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all"
            style={
              activeTab === tab.id
                ? { background: '#B8962E', color: '#0F0D0A', boxShadow: '0 2px 8px rgba(184,150,46,0.3)' }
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
                <h3 className="text-sm font-semibold text-white">הוסף רשומת פעולה</h3>
                <button onClick={() => setShowLogForm(false)} className="text-slate-500 hover:text-slate-300 transition-colors"><X size={16} /></button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-slate-400 block mb-2">סוג פעולה</label>
                  <div className="flex gap-2 flex-wrap">
                    {(['שיחה', 'אימייל', 'וואטסאפ', 'SMS', 'מכתב התראה'] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setLogForm({ ...logForm, actionType: t })}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                          logForm.actionType === t
                            ? `${ACTION_COLORS[t]} border-current`
                            : 'text-slate-500 border-[rgba(99,102,241,0.15)] hover:border-[rgba(99,102,241,0.3)]'
                        }`}
                      >
                        {ACTION_ICONS[t]}{t}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">תיאור הפעולה *</label>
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
                  <label className="text-xs text-slate-400 block mb-1.5">תוצאה / סיכום קצר</label>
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
              <Clock size={40} className="mx-auto mb-3 text-slate-700" />
              <p className="text-slate-500 text-sm">אין פעולות מתועדות עדיין</p>
              <p className="text-slate-600 text-xs mt-1">תעד כל שיחה, מייל, או פעולה שבוצעה בתיק</p>
            </div>
          ) : (
            <div className="space-y-3">
              {caseInteractions.map((item) => (
                <div key={item.id} className="glass-card p-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${ACTION_COLORS[item.actionType] ?? 'text-slate-400 bg-slate-500/10 border-slate-500/20'}`}>
                      {ACTION_ICONS[item.actionType] ?? <FileText size={14} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <span className={`status-badge border text-xs ${ACTION_COLORS[item.actionType] ?? ''}`}>
                          {item.actionType}
                        </span>
                        <span className="text-xs text-slate-500" dir="ltr">{formatDateTime(item.timestamp)}</span>
                      </div>
                      <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{item.content}</p>
                      {item.outcome && (
                        <div className="mt-2 px-3 py-1.5 rounded-lg text-xs" style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.12)' }}>
                          <span className="text-amber-400 font-medium">תוצאה: </span>
                          <span className="text-slate-400">{item.outcome}</span>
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
              <h3 className="text-sm font-semibold text-white mb-4">הגדר הסדר תשלומים</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">סכום הסדר כולל (₪)</label>
                  <input type="number" value={settlForm.totalSettlementAmount}
                    onChange={(e) => setSettlForm({ ...settlForm, totalSettlementAmount: e.target.value })}
                    className="input-field" placeholder="50000" />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">מספר תשלומים</label>
                  <input type="number" value={settlForm.totalInstallments}
                    onChange={(e) => setSettlForm({ ...settlForm, totalInstallments: e.target.value })}
                    className="input-field" min="1" />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">אמצעי תשלום</label>
                  <select value={settlForm.paymentMethod}
                    onChange={(e) => setSettlForm({ ...settlForm, paymentMethod: e.target.value as FinancialSettlement['paymentMethod'] })}
                    className="input-field">
                    {['העברה בנקאית', 'שיקים', 'מזומן', 'כרטיס אשראי'].map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">תאריך תשלום ראשון</label>
                  <input type="date" value={settlForm.startDate}
                    onChange={(e) => setSettlForm({ ...settlForm, startDate: e.target.value })}
                    className="input-field" />
                </div>
              </div>
              {settlForm.totalSettlementAmount && settlForm.totalInstallments && (
                <div className="mt-3 px-4 py-3 rounded-lg text-sm" style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)' }}>
                  <span className="text-emerald-400">תשלום חודשי: </span>
                  <span className="text-white font-bold">
                    {formatCurrency(parseFloat(settlForm.totalSettlementAmount) / parseInt(settlForm.totalInstallments))}
                  </span>
                  <span className="text-slate-400 ms-2">× {settlForm.totalInstallments} תשלומים</span>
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
                  { label: 'סה"כ הסדר', value: formatCurrency(totalSettlement), color: 'text-white' },
                  { label: 'שולם', value: formatCurrency(totalPaid), color: 'text-emerald-400' },
                  { label: 'נותר', value: formatCurrency(totalSettlement - totalPaid), color: 'text-rose-400' },
                ].map(({ label, value, color }) => (
                  <div key={label} className="glass-card p-4 text-center">
                    <p className="text-xs text-slate-500 mb-1">{label}</p>
                    <p className={`text-lg font-bold ${color}`}>{value}</p>
                  </div>
                ))}
              </div>
              <div className="glass-card p-4">
                <div className="flex justify-between text-xs text-slate-400 mb-2">
                  <span>התקדמות גבייה • {caseSettlement.paymentMethod}</span>
                  <span className="text-emerald-400 font-semibold">{collectionPct}%</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${collectionPct}%`, background: 'linear-gradient(90deg,#B8962E,#2D9B6F)' }} />
                </div>
              </div>
              <div className="glass-card overflow-hidden">
                <div className="p-4" style={{ borderBottom: '1px solid rgba(99,102,241,0.08)' }}>
                  <h3 className="text-sm font-semibold text-white">לוח תשלומים</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead><tr>
                      <th>מס'</th><th>תאריך יעד</th><th>סכום</th><th>סטטוס</th><th>עדכן</th>
                    </tr></thead>
                    <tbody>
                      {caseSettlement.installmentsTracker.map((inst) => (
                        <tr key={inst.installmentNumber}>
                          <td className="text-slate-500 font-mono text-xs">#{inst.installmentNumber}</td>
                          <td dir="ltr">{formatDate(inst.dueDate)}</td>
                          <td className="font-medium text-white">{formatCurrency(inst.amount)}</td>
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
            <h3 className="text-sm font-semibold text-white">פרטי התיק</h3>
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
                <label className="text-xs text-slate-500 block mb-1">{label}</label>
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
                  <p dir={dir} className="text-sm text-white py-2 px-3 rounded-lg"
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
                <label className="text-xs text-slate-500 block mb-1">
                  {field === 'restrictions' ? 'עיקולים והגבלות' : 'הערות'}
                </label>
                {isEditing && editData ? (
                  <textarea
                    value={(editData as Record<string, unknown>)[field] as string ?? ''}
                    onChange={(e) => setEditData({ ...editData, [field]: e.target.value } as typeof editData)}
                    className="input-field" rows={2}
                  />
                ) : (
                  <p className="text-sm text-white py-2 px-3 rounded-lg min-h-[40px]"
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
```

---
## src/pages/ImportPage.tsx
```
import { useState, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { useAppStore } from '@/store';
import { generateId } from '@/lib/utils';
import { validateIsraeliId } from '@/lib/validators';
import type { PropertyOwner } from '@/types';
import { Upload, CheckCircle, AlertCircle, FileSpreadsheet, ArrowLeft } from 'lucide-react';

const EXCEL_COLUMNS = [
  { key: 'serialNumber', label: 'מס"ד / תת חלקה', required: false },
  { key: 'agreementSigned', label: 'הסכם חתום', required: false },
  { key: 'fullSignature', label: 'חתימה מלאה', required: false },
  { key: 'fullName', label: 'שם מלא', required: true },
  { key: 'idNumber', label: 'ת.ז', required: false },
  { key: 'sharedPropertyShare', label: 'החלק ברכוש המשותף', required: false },
  { key: 'signingDate', label: 'תאריך חתימה על הסכם', required: false },
  { key: 'propertyShareRatio', label: 'חלקו ברכוש המשותף', required: false },
  { key: 'phone', label: 'מספר טלפון', required: false },
  { key: 'email', label: 'Email', required: false },
  { key: 'ownershipType', label: 'סוג בעלות', required: false },
  { key: 'relativeShare', label: 'החלק היחסי', required: false },
  { key: 'floor', label: 'קומה', required: false },
  { key: 'area', label: 'שטח', required: false },
  { key: 'deedNumber', label: 'מספר שטר', required: false },
  { key: 'attachments', label: 'הצמדות', required: false },
  { key: 'contactPerson', label: 'איש קשר', required: false },
  { key: 'mortgage', label: 'משכנתה', required: false },
  { key: 'registryNotes', label: 'הערות בנסח', required: false },
  { key: 'birthDate', label: 'תאריך לידה', required: false },
  { key: 'livingInApartment', label: 'מתגוררים בדירה?', required: false },
  { key: 'disability', label: 'נכות?', required: false },
  { key: 'signatureNotes', label: 'הערות לחתימה', required: false },
  { key: 'signingAttorney', label: 'עו"ד מחתים', required: false },
];

type MappingState = Record<string, string>;

function parseBool(val: unknown): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    const v = val.trim().toLowerCase();
    return v === 'כן' || v === 'yes' || v === 'true' || v === '1' || v === 'v' || v === '✓';
  }
  if (typeof val === 'number') return val === 1;
  return false;
}

export function ImportPage() {
  const { addOwners } = useAppStore();
  const [step, setStep] = useState<'upload' | 'map' | 'validate' | 'done'>('upload');
  const [sheets, setSheets] = useState<string[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawData, setRawData] = useState<unknown[][]>([]);
  const [mapping, setMapping] = useState<MappingState>({});
  const [validationResults, setValidationResults] = useState<{ valid: PropertyOwner[]; errors: string[] }>({ valid: [], errors: [] });
  const [fileName, setFileName] = useState('');

  const handleFile = useCallback((file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const data = new Uint8Array(e.target!.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: 'array', codepage: 65001 });
      setSheets(wb.SheetNames);
      const firstSheet = wb.SheetNames.find(n => n !== 'מבט על') ?? wb.SheetNames[0];
      const ws = wb.Sheets[firstSheet];
      const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
      const hdrs = (rows[0] as string[]).map(String);
      setHeaders(hdrs);
      setRawData(rows.slice(1) as unknown[][]);
      const autoMap: MappingState = {};
      EXCEL_COLUMNS.forEach((col) => {
        const idx = hdrs.findIndex((h) => h.trim() === col.label.trim());
        if (idx !== -1) autoMap[col.key] = String(idx);
      });
      setMapping(autoMap);
      setStep('map');
    };
    reader.readAsArrayBuffer(file);
  }, []);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleValidate = () => {
    const valid: PropertyOwner[] = [];
    const errors: string[] = [];
    rawData.forEach((row, rowIdx) => {
      const get = (key: string) => {
        const idx = mapping[key];
        if (idx === undefined || idx === '') return '';
        return String((row as unknown[])[parseInt(idx)] ?? '').trim();
      };
      const fullName = get('fullName');
      if (!fullName) return;
      const idNumber = get('idNumber');
      if (idNumber && !validateIsraeliId(idNumber)) {
        errors.push(`שורה ${rowIdx + 2}: ת.ז "${idNumber}" לא תקינה (${fullName})`);
      }
      valid.push({
        id: generateId(),
        serialNumber: get('serialNumber') || String(rowIdx + 1),
        agreementSigned: parseBool(get('agreementSigned')),
        fullSignature: parseBool(get('fullSignature')),
        fullName,
        idNumber,
        sharedPropertyShare: get('sharedPropertyShare'),
        signingDate: get('signingDate') || undefined,
        propertyShareRatio: get('propertyShareRatio'),
        phone: get('phone'),
        email: get('email'),
        ownershipType: (get('ownershipType') as PropertyOwner['ownershipType']) || 'בעלות',
        relativeShare: get('relativeShare'),
        floor: get('floor'),
        area: get('area'),
        deedNumber: get('deedNumber'),
        attachments: get('attachments'),
        contactPerson: get('contactPerson'),
        mortgage: get('mortgage'),
        registryNotes: get('registryNotes'),
        birthDate: get('birthDate') || undefined,
        livingInApartment: parseBool(get('livingInApartment')),
        disability: parseBool(get('disability')),
        signatureNotes: get('signatureNotes'),
        signingAttorney: get('signingAttorney'),
        signatureStatus: parseBool(get('agreementSigned')) ? 'חתם' : 'לא חתם',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    });
    setValidationResults({ valid, errors });
    setStep('validate');
  };

  const handleImport = () => {
    addOwners(validationResults.valid);
    setStep('done');
  };

  const reset = () => {
    setStep('upload');
    setSheets([]);
    setHeaders([]);
    setRawData([]);
    setMapping({});
    setFileName('');
  };

  // Check if the loaded file has real data rows
  const hasRealData = rawData.filter(r => {
    const idx = mapping['fullName'];
    if (idx === undefined) return false;
    const val = String((r as unknown[])[parseInt(idx)] ?? '').trim();
    return val.length > 2 && !val.includes('להעתיק');
  }).length > 0;

  const loadDemoData = () => {
    const now = new Date().toISOString();
    const demo: PropertyOwner[] = [
      { id: generateId(), serialNumber: '1', agreementSigned: true, fullSignature: true, fullName: 'דוד כהן', idNumber: '123456782', sharedPropertyShare: '1/8', phone: '052-1234567', email: 'david@example.com', ownershipType: 'בעלות', relativeShare: '12.5%', floor: '2', area: '85', deedNumber: '12345', attachments: 'חניה 3', contactPerson: '', mortgage: 'כן', registryNotes: '', livingInApartment: true, disability: false, signatureNotes: '', signingAttorney: 'עו"ד לוי', signatureStatus: 'חתם', propertyShareRatio: '1/8', createdAt: now, updatedAt: now },
      { id: generateId(), serialNumber: '2', agreementSigned: true, fullSignature: false, fullName: 'שרה לוי', idNumber: '234567890', sharedPropertyShare: '1/8', phone: '054-2345678', email: 'sara@example.com', ownershipType: 'בעלות', relativeShare: '12.5%', floor: '3', area: '92', deedNumber: '12346', attachments: 'מחסן 5', contactPerson: 'בעל: מאיר', mortgage: 'לא', registryNotes: '', livingInApartment: true, disability: false, signatureNotes: 'ממתין לחתימה מלאה', signingAttorney: 'עו"ד לוי', signatureStatus: 'חתם', propertyShareRatio: '1/8', createdAt: now, updatedAt: now },
      { id: generateId(), serialNumber: '3', agreementSigned: false, fullSignature: false, fullName: 'משה אברהם', idNumber: '345678901', sharedPropertyShare: '1/8', phone: '050-3456789', email: '', ownershipType: 'חכירה', relativeShare: '12.5%', floor: '4', area: '78', deedNumber: '12347', attachments: '', contactPerson: '', mortgage: 'כן', registryNotes: 'עיקול', livingInApartment: false, disability: false, signatureNotes: 'לא ניתן לאתר', signingAttorney: '', signatureStatus: 'לא חתם', propertyShareRatio: '1/8', createdAt: now, updatedAt: now },
      { id: generateId(), serialNumber: '4', agreementSigned: true, fullSignature: true, fullName: 'רחל פרץ', idNumber: '456789012', sharedPropertyShare: '1/8', phone: '053-4567890', email: 'rachel@example.com', ownershipType: 'בעלות', relativeShare: '12.5%', floor: '1', area: '110', deedNumber: '12348', attachments: 'חניה 7, מחסן 2', contactPerson: '', mortgage: 'לא', registryNotes: '', livingInApartment: true, disability: true, signatureNotes: '', signingAttorney: 'עו"ד כהן', signatureStatus: 'חתם', propertyShareRatio: '1/8', createdAt: now, updatedAt: now },
      { id: generateId(), serialNumber: '5', agreementSigned: false, fullSignature: false, fullName: 'יוסף מזרחי', idNumber: '567890123', sharedPropertyShare: '1/8', phone: '055-5678901', email: 'yosef@example.com', ownershipType: 'בעלות', relativeShare: '12.5%', floor: '5', area: '88', deedNumber: '12349', attachments: 'חניה 12', contactPerson: '', mortgage: 'כן', registryNotes: '', livingInApartment: true, disability: false, signatureNotes: 'מחכה לעו"ד', signingAttorney: '', signatureStatus: 'בתהליך', propertyShareRatio: '1/8', createdAt: now, updatedAt: now },
      { id: generateId(), serialNumber: '6', agreementSigned: true, fullSignature: true, fullName: 'חנה ביטון', idNumber: '678901234', sharedPropertyShare: '1/8', phone: '058-6789012', email: 'hana@example.com', ownershipType: 'בעלות', relativeShare: '12.5%', floor: '6', area: '95', deedNumber: '12350', attachments: 'מחסן 8', contactPerson: '', mortgage: 'לא', registryNotes: '', livingInApartment: false, disability: false, signatureNotes: '', signingAttorney: 'עו"ד לוי', signatureStatus: 'חתם', propertyShareRatio: '1/8', createdAt: now, updatedAt: now },
      { id: generateId(), serialNumber: '7', agreementSigned: false, fullSignature: false, fullName: 'אברהם שמש', idNumber: '789012345', sharedPropertyShare: '1/8', phone: '052-7890123', email: '', ownershipType: 'חכירה', relativeShare: '12.5%', floor: '7', area: '82', deedNumber: '12351', attachments: '', contactPerson: 'בת: מרים 054-111', mortgage: 'כן', registryNotes: 'הערת אזהרה', livingInApartment: true, disability: false, signatureNotes: 'סירב לחתום', signingAttorney: '', signatureStatus: 'סירב', propertyShareRatio: '1/8', createdAt: now, updatedAt: now },
      { id: generateId(), serialNumber: '8', agreementSigned: true, fullSignature: true, fullName: 'מרים גולן', idNumber: '890123456', sharedPropertyShare: '1/8', phone: '054-8901234', email: 'miriam@example.com', ownershipType: 'בעלות', relativeShare: '12.5%', floor: '8', area: '100', deedNumber: '12352', attachments: 'חניה 15, מחסן 11', contactPerson: '', mortgage: 'לא', registryNotes: '', livingInApartment: true, disability: false, signatureNotes: '', signingAttorney: 'עו"ד כהן', signatureStatus: 'חתם', propertyShareRatio: '1/8', createdAt: now, updatedAt: now },
    ];
    addOwners(demo);
    setValidationResults({ valid: demo, errors: [] });
    setStep('done');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h2 className="page-title">יבוא אקסל</h2>
        <p className="page-subtitle">ייבוא בעלי דירות מקובץ אקסל</p>
      </div>

      <div className="flex items-center gap-3 mb-6">
        {(['upload', 'map', 'validate', 'done'] as const).map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
              step === s ? 'text-[#0F0D0A]' :
              (['upload', 'map', 'validate', 'done'] as const).indexOf(step) > i ? 'bg-emerald-700 text-white' :
              'text-[#5A4E3A]'
            }`}
            style={step === s ? { background: '#B8962E' } : (['upload','map','validate','done'] as const).indexOf(step) > i ? {} : { background: '#231F19' }}
            >{i + 1}</div>
            <span className="text-xs hidden sm:block" style={{ color: '#A89070' }}>
              {s === 'upload' ? 'העלאה' : s === 'map' ? 'מיפוי עמודות' : s === 'validate' ? 'אימות' : 'סיום'}
            </span>
            {i < 3 && <div className="w-8 h-px" style={{ background: 'rgba(184,150,46,0.15)' }} />}
          </div>
        ))}
      </div>

      {step === 'upload' && (
        <div className="space-y-4">
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            className="glass-card border-2 border-dashed border-[#3b4f6e] rounded-xl p-12 text-center cursor-pointer hover:border-yellow-600/40 transition-colors"
            onClick={() => document.getElementById('file-input')?.click()}
          >
            <input
              id="file-input"
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
            <FileSpreadsheet size={48} className="mx-auto mb-4" style={{ color: '#C9A84C' }} />
            <p className="text-white font-medium mb-1">גרור אקסל לכאן או לחץ לבחירה</p>
            <p className="text-slate-400 text-sm">תומך בקבצי .xlsx ו-.xls</p>
          </div>

          {/* Demo data option on upload screen too */}
          <div className="glass-card p-5 text-center">
            <p className="text-sm text-slate-400 mb-3">אין לך קובץ אקסל עכשיו? טען נתוני דמו לבדיקת המערכת</p>
            <button onClick={loadDemoData} className="btn-emerald">
              <CheckCircle size={15} />
              טען 8 נתוני דמו לדוגמה
            </button>
          </div>
        </div>
      )}

      {step === 'map' && (
        <div className="space-y-4">
          <div className="glass-card p-4">
            <div className="flex items-center gap-2 mb-3">
              <Upload size={16} className="text-indigo-400" />
              <span className="text-sm text-white font-medium">{fileName}</span>
            </div>
            {sheets.length > 1 && (
              <div className="mb-4">
                <label className="text-xs text-slate-400 block mb-1">גיליונות זמינים: {sheets.join(', ')}</label>
              </div>
            )}
            <p className="text-xs text-slate-400">נמצאו {rawData.length} שורות נתונים • {headers.length} עמודות</p>
          </div>

          {/* Empty file warning */}
          {!hasRealData && headers.length > 0 && (
            <div className="rounded-xl p-4 flex items-start gap-3" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
              <AlertCircle size={18} className="text-amber-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-amber-300">הקובץ ריק — זוהי תבנית ריקה</p>
                <p className="text-xs text-amber-300/60 mt-0.5 mb-3">לא נמצאו נתונים אמיתיים בקובץ. הוסף נתונים לאקסל, או טען נתוני דמו כדי לבדוק את המערכת.</p>
                <button onClick={loadDemoData} className="btn-emerald" style={{ fontSize: '13px', padding: '7px 14px' }}>
                  <CheckCircle size={14} />
                  טען 8 נתוני דמו לדוגמה
                </button>
              </div>
            </div>
          )}

          <div className="glass-card p-5">
            <h3 className="text-sm font-semibold text-white mb-4">מיפוי עמודות</h3>
            <p className="text-xs text-slate-400 mb-4">התאמה אוטומטית בוצעה. עדכן לפי הצורך:</p>
            <div className="grid grid-cols-1 gap-3">
              {EXCEL_COLUMNS.map((col) => (
                <div key={col.key} className="flex items-center gap-4">
                  <div className="w-48 text-sm text-slate-300 shrink-0">
                    {col.label}
                    {col.required && <span className="text-rose-400 ms-1">*</span>}
                  </div>
                  <select
                    value={mapping[col.key] ?? ''}
                    onChange={(e) => setMapping({ ...mapping, [col.key]: e.target.value })}
                    className="input-field flex-1"
                  >
                    <option value="">-- לא ממופה --</option>
                    {headers.map((h, i) => (
                      <option key={i} value={String(i)}>{h || `עמודה ${i + 1}`}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={handleValidate} className="btn-primary">אמת נתונים</button>
              <button onClick={reset} className="btn-secondary">חזור</button>
            </div>
          </div>
        </div>
      )}

      {step === 'validate' && (
        <div className="space-y-4">
          <div className="glass-card p-5">
            <div className="flex items-center gap-3 mb-4">
              <CheckCircle size={20} className="text-emerald-400" />
              <span className="text-white font-medium">{validationResults.valid.length} רשומות תקינות</span>
            </div>
            {validationResults.errors.length > 0 && (
              <div className="space-y-1 mb-4">
                <div className="flex items-center gap-2 text-amber-400 text-sm mb-2">
                  <AlertCircle size={16} />
                  <span>{validationResults.errors.length} אזהרות (הרשומות עדיין ייובאו)</span>
                </div>
                {validationResults.errors.map((err, i) => (
                  <div key={i} className="text-xs text-amber-300/70 ps-4 border-s border-amber-500/30">{err}</div>
                ))}
              </div>
            )}
            <div className="flex gap-3">
              <button onClick={handleImport} className="btn-emerald">
                יבא {validationResults.valid.length} רשומות
              </button>
              <button onClick={() => setStep('map')} className="btn-secondary">
                <ArrowLeft size={14} />
                חזור
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div className="glass-card p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={32} className="text-emerald-400" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">היבוא הושלם בהצלחה!</h3>
          <p className="text-slate-400 text-sm mb-5">{validationResults.valid.length} בעלי דירות נוספו למערכת</p>
          <button onClick={reset} className="btn-primary">יבא קובץ נוסף</button>
        </div>
      )}
    </div>
  );
}
```

---
## src/pages/TasksPage.tsx
```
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
          .fc-toolbar-title { font-size: 1rem !important; font-weight: 600; color: #f1f5f9; }
          .fc-button { background: #1e2d45 !important; border: 1px solid #3b4f6e !important; color: #94a3b8 !important; font-size: 0.8rem !important; }
          .fc-button:hover { background: #1a2438 !important; color: #f1f5f9 !important; }
          .fc-button-active { background: #B8962E !important; color: #0F0D0A !important; }
          .fc-col-header-cell { background: #0d1526; }
          .fc-col-header-cell-cushion { color: #94a3b8; font-size: 0.8rem; padding: 8px; }
          .fc-daygrid-day { background: #111827; }
          .fc-daygrid-day:hover { background: #1a2438; }
          .fc-daygrid-day-number { color: #94a3b8; font-size: 0.8rem; }
          .fc-day-today { background: #1a2438 !important; }
          .fc-day-today .fc-daygrid-day-number { color: #C9A84C !important; font-weight: 700; }
          .fc-scrollgrid { border-color: #1e2d45 !important; }
          .fc-scrollgrid td, .fc-scrollgrid th { border-color: #1e2d45 !important; }
          .fc-event { border-radius: 6px; padding: 2px 4px; font-size: 0.75rem; border: none !important; }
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
        <div className="p-4 border-b border-[#1e2d45]">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Calendar size={15} className="text-indigo-400" />
            רשימת משימות
          </h3>
        </div>
        {tasks.length === 0 ? (
          <div className="text-center py-10 text-slate-500 text-sm">לחץ על תאריך בלוח השנה להוספת משימה</div>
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
                    <td className="font-medium text-white">{t.title}</td>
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
                      <button onClick={() => deleteTask(t.id)} className="p-1.5 rounded text-slate-500 hover:text-rose-400 transition-colors">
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
              <h3 className="text-lg font-semibold text-white">משימה חדשה</h3>
              <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-white transition-colors">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 block mb-1.5">כותרת *</label>
                <input
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="input-field"
                  placeholder="כותרת המשימה"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">סוג</label>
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
                  <label className="text-xs text-slate-400 block mb-1.5">עדיפות</label>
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
                  <label className="text-xs text-slate-400 block mb-1.5">התחלה</label>
                  <input
                    type="datetime-local"
                    value={newTask.startDatetime}
                    onChange={(e) => setNewTask({ ...newTask, startDatetime: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">סיום</label>
                  <input
                    type="datetime-local"
                    value={newTask.endDatetime}
                    onChange={(e) => setNewTask({ ...newTask, endDatetime: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1.5">קישור לתיק (אופציונלי)</label>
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
                <label className="text-xs text-slate-400 block mb-1.5">תיאור</label>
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
```

---
## src/pages/LettersPage.tsx
```
import { useState } from 'react';
import { useAppStore } from '@/store';
import { generateId } from '@/lib/utils';
import { formatCurrency } from '@/lib/interest';
import { Mail, Send, Plus, X } from 'lucide-react';
import type { SentLetter } from '@/types';

const LETTER_TEMPLATES = [
  {
    id: 'warning-1',
    name: 'מכתב התראה ראשון',
    generate: (name: string, id: string, balance: number) => `
      <div style="direction:rtl;font-family:Arial,sans-serif;padding:32px;line-height:1.8;color:#1a1a1a">
        <h2 style="color:#1e3a5f;border-bottom:2px solid #6366f1;padding-bottom:8px">מכתב התראה ראשון</h2>
        <p>לכבוד,<br/><strong>${name}</strong><br/>ת.ז: ${id}</p>
        <p>הננו לפנות אליך בעניין חוב בסך <strong style="color:#e53e3e">${formatCurrency(balance)}</strong> המגיע לנו ממך.</p>
        <p>הינך מתבקש/ת לסלק את החוב הנ"ל תוך <strong>14 יום</strong> מקבלת מכתב זה.</p>
        <p>במידה ולא יבוצע תשלום, נאלץ לנקוט בהליכים משפטיים.</p>
        <p style="margin-top:32px">בכבוד רב,<br/>משרד עורכי הדין</p>
      </div>
    `,
  },
  {
    id: 'warning-before-execution',
    name: 'התראה לפני הוצאה לפועל',
    generate: (name: string, id: string, balance: number) => `
      <div style="direction:rtl;font-family:Arial,sans-serif;padding:32px;line-height:1.8;color:#1a1a1a">
        <h2 style="color:#c53030;border-bottom:2px solid #e53e3e;padding-bottom:8px">התראה לפני הוצאה לפועל</h2>
        <p>לכבוד,<br/><strong>${name}</strong><br/>ת.ז: ${id}</p>
        <p>על אף פניותינו הקודמות, חובך בסך <strong style="color:#e53e3e">${formatCurrency(balance)}</strong> טרם נפרע.</p>
        <p><strong>הינך מוזהר/ת בזאת כי אם לא תסלק חובך תוך 7 ימים</strong>, נגיש תביעה ללשכת ההוצאה לפועל.</p>
        <p>הגשת תביעה תגרור עלויות משפטיות נוספות שיחולו עליך.</p>
        <p style="margin-top:32px;color:#c53030;font-weight:bold">לסילוק החוב לאלתר,<br/>משרד עורכי הדין</p>
      </div>
    `,
  },
  {
    id: 'final-warning',
    name: 'מכתב דרישה סופי',
    generate: (name: string, id: string, balance: number) => `
      <div style="direction:rtl;font-family:Arial,sans-serif;padding:32px;line-height:1.8;color:#1a1a1a">
        <h2 style="color:#742a2a;border-bottom:3px solid #e53e3e;padding-bottom:8px">מכתב דרישה סופי ואחרון</h2>
        <p>לכבוד,<br/><strong>${name}</strong><br/>ת.ז: ${id}</p>
        <p>זוהי הודעה אחרונה לפני נקיטת הליכים משפטיים מלאים.</p>
        <p>סכום החוב: <strong style="color:#e53e3e;font-size:1.2em">${formatCurrency(balance)}</strong></p>
        <p>יש לשלם את מלוא הסכום תוך <strong>48 שעות</strong>.</p>
        <p style="margin-top:32px;color:#742a2a;font-weight:bold">ללא ברירה,<br/>משרד עורכי הדין</p>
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
    if (c && tmpl) {
      setPreview(tmpl.generate(c.debtorName, c.debtorId, c.currentBalance));
    }
  };

  const handleSend = () => {
    const selectedCase = cases.find((c) => c.id === selectedCaseId);
    if (!selectedCase) return;
    const tmpl = LETTER_TEMPLATES.find((t) => t.id === selectedTemplate)!;
    const letter: SentLetter = {
      id: generateId(),
      caseId: selectedCase.id,
      letterType: tmpl.name,
      templateId: tmpl.id,
      sentDate: new Date().toISOString(),
      status: 'נשלח',
      recipientName: selectedCase.debtorName,
      recipientEmail: selectedCase.debtorEmail,
    };
    addSentLetter(letter);
    setShowCompose(false);
    setPreview('');
    setSelectedCaseId('');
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
          <div className="glass-card p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-white">שלח מכתב התראה</h3>
              <button onClick={() => setShowCompose(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-white transition-colors">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 block mb-1.5">בחר תיק:</label>
                <select
                  value={selectedCaseId}
                  onChange={(e) => {
                    setSelectedCaseId(e.target.value);
                    updatePreview(e.target.value, selectedTemplate);
                  }}
                  className="input-field"
                >
                  <option value="">-- בחר תיק --</option>
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>{c.debtorName} ({c.internalCaseNumber})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1.5">תבנית מכתב:</label>
                <select
                  value={selectedTemplate}
                  onChange={(e) => {
                    setSelectedTemplate(e.target.value);
                    if (selectedCaseId) updatePreview(selectedCaseId, e.target.value);
                  }}
                  className="input-field"
                >
                  {LETTER_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              {preview && (
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">תצוגה מקדימה:</label>
                  <div
                    className="rounded-lg p-4 bg-white text-sm"
                    dangerouslySetInnerHTML={{ __html: preview }}
                  />
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleSend}
                  disabled={!selectedCaseId}
                  className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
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
        <div className="p-4 border-b border-[#1e2d45]">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Mail size={15} className="text-indigo-400" />
            מכתבים שנשלחו
          </h3>
        </div>
        {sentLetters.length === 0 ? (
          <div className="text-center py-10 text-slate-500 text-sm">טרם נשלחו מכתבים</div>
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
                      <span className={`status-badge ${
                        l.status === 'נשלח' ? 'status-open' :
                        l.status === 'נמסר' ? 'status-settlement' : 'status-signed'
                      }`}>{l.status}</span>
                    </td>
                    <td>
                      <select
                        value={l.status}
                        onChange={(e) => updateLetterStatus(l.id, e.target.value as SentLetter['status'])}
                        className="input-field text-xs py-1 px-2 h-auto"
                      >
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
```

---
## src/pages/ReportsPage.tsx
```
import { useAppStore } from '@/store';
import { formatCurrency } from '@/lib/interest';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';

const COLORS = ['#B8962E', '#2D9B6F', '#C4870E', '#C43A3A', '#7A5FAF'];

export function ReportsPage() {
  const { cases, propertyOwners, tasks } = useAppStore();

  const statusData = [
    { name: 'פתוח', value: cases.filter(c => c.status === 'פתוח').length },
    { name: 'הסדר', value: cases.filter(c => c.status === 'הסדר').length },
    { name: 'בית משפט', value: cases.filter(c => c.status === 'בית משפט').length },
    { name: 'סגור', value: cases.filter(c => c.status === 'סגור').length },
  ];

  const totalOriginal = cases.reduce((s, c) => s + c.originalDebtAmount, 0);
  const totalCurrent = cases.reduce((s, c) => s + c.currentBalance, 0);
  const collected = totalOriginal - totalCurrent;

  const debtData = [
    { name: 'חוב מקורי', amount: totalOriginal },
    { name: 'יתרה נוכחית', amount: totalCurrent },
    { name: 'נגבה', amount: Math.max(0, collected) },
  ];

  const signatureData = [
    { name: 'חתמו', value: propertyOwners.filter(o => o.agreementSigned).length },
    { name: 'לא חתמו', value: propertyOwners.filter(o => !o.agreementSigned).length },
  ];

  const taskData = [
    { name: 'ממתין', value: tasks.filter(t => t.status === 'ממתין').length },
    { name: 'בתהליך', value: tasks.filter(t => t.status === 'בתהליך').length },
    { name: 'הושלם', value: tasks.filter(t => t.status === 'הושלם').length },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="page-title">דוחות וניתוח</h2>
        <p className="page-subtitle">סיכום ביצועים ומדדי מפתח</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'סה"כ חוב מקורי', value: formatCurrency(totalOriginal), color: 'text-rose-400' },
          { label: 'יתרה לגבייה', value: formatCurrency(totalCurrent), color: 'text-amber-400' },
          { label: 'נגבה עד כה', value: formatCurrency(Math.max(0, collected)), color: 'text-emerald-400' },
          { label: 'אחוז גבייה', value: totalOriginal > 0 ? `${Math.round((collected / totalOriginal) * 100)}%` : '0%', color: 'text-yellow-500' },
        ].map((kpi) => (
          <div key={kpi.label} className="glass-card p-4">
            <p className="text-xs text-slate-400 mb-1">{kpi.label}</p>
            <p className={`text-xl font-bold ${kpi.color}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-white mb-4">סטטוס תיקים</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={statusData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={true}>
                {statusData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: '8px', color: '#f1f5f9' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-white mb-4">ניתוח חובות (₪)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={debtData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" />
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={(v: number) => `₪${(v / 1000).toFixed(0)}K`} />
              <Tooltip
                contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: '8px', color: '#f1f5f9' }}
              />
              <Bar dataKey="amount" fill="#B8962E" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-white mb-4">חתימות בעלי דירות</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={signatureData} cx="50%" cy="50%" innerRadius={50} outerRadius={85} dataKey="value">
                <Cell fill="#10b981" />
                <Cell fill="#1e2d45" />
              </Pie>
              <Legend formatter={(value: string) => <span style={{ color: '#94a3b8', fontSize: '12px' }}>{value}</span>} />
              <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: '8px', color: '#f1f5f9' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-white mb-4">סטטוס משימות</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={taskData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" />
              <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} width={60} />
              <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: '8px', color: '#f1f5f9' }} />
              <Bar dataKey="value" fill="#7c3aed" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
```

