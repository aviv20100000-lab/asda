import { ImportPage } from '@/pages/ImportPage';

export default function App() {
  return (
    <div className="min-h-screen bg-[#09090b]">
      <div className="dot-matrix-bg" aria-hidden="true" />
      <header className="relative z-10 border-b border-white/[0.06] bg-[#111118]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-4 py-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-4">
            <div className="rounded-xl bg-white p-2 shadow-lg shadow-black/20">
              <img src="/images/logo.png" alt="ליבן קובי ושות׳" className="h-10 w-auto object-contain sm:h-12" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-white sm:text-lg">מערכת ניהול דיירים</h1>
              <p className="truncate text-xs text-[#64748B]">קליטת מסמכים, כרטיסי לקוח וייצוא Excel</p>
            </div>
          </div>
          <span className="hidden rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 sm:inline-flex">
            הנתונים נשמרים במערכת
          </span>
        </div>
      </header>
      <main className="relative z-10 mx-auto max-w-[1500px] p-4 sm:p-7 lg:p-9">
        <ImportPage />
      </main>
    </div>
  );
}
