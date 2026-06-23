import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { useAppStore } from './store/index.ts'

// טעינת נתונים מהשרת בסטארטאפ (Supabase גובר על localStorage)
fetch('/api/state')
  .then((r) => r.ok ? r.json() : null)
  .then((res) => {
    if (!res?.data) return;
    const { projects, propertyOwners } = res.data;
    if (Array.isArray(projects)) {
      useAppStore.setState({ projects });
      if (projects[0]?.id) {
        useAppStore.setState({ activeProjectId: projects[0].id });
      }
    }
    if (Array.isArray(propertyOwners)) {
      useAppStore.setState({ propertyOwners });
    }
  })
  .catch(() => { /* ממשיך עם localStorage אם השרת לא זמין */ });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
