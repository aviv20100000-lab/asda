import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

/*
  STACKING ORDER (no stacking-context traps):
  ─────────────────────────────────────────────
  z-0   : dot-matrix background (pointer-events: none)
  z-40  : TopBar  (position: fixed)
  z-50  : Sidebar (position: fixed)
  z-[100]: modals (position: fixed, rendered inside page
             components — main must NOT create a stacking
             context, so we keep position/z-index off <main>)

  RULE: Never set both `position` AND `z-index` on <main>.
  That would create a stacking context that traps fixed
  descendants (modals, tooltips) below the sidebar.

  ENTRY ANIMATIONS: Applied directly on <aside> and <header>
  inside their own components via CSS classes. Wrapping them
  in an animated <div> would make the fixed children relative
  to the wrapper's stacking context — breaking positioning.
*/
export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-base)' }}>

      {/* Dot-matrix ambient background — absolutely no stacking context */}
      <div className="dot-matrix-bg" aria-hidden="true" />

      {/* Sidebar & TopBar animate themselves internally */}
      <Sidebar />
      <TopBar />

      {/*
        <main> intentionally has NO position + z-index pair.
        This prevents it from becoming a stacking context that
        would trap fixed-position modals rendered by child pages.
      */}
      <main className="me-16 lg:me-72 pt-16 min-h-screen transition-[margin] duration-300 layout-main-enter">
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
