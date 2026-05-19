import { Moon, Sun, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';

export function Topbar() {
  const activeYearSetting = useLiveQuery(() => db.settings.get('active_academic_year'));
  const activeYear = activeYearSetting?.value || '...';

  const adminStr = localStorage.getItem('loggedInAdmin');
  const adminData = adminStr ? JSON.parse(adminStr) : { name: 'Admin Utama', role: 'Staff Admin' };

  // Hardcoded dark mode toggle for now, ideally managed by context
  const toggleTheme = () => {
    document.documentElement.classList.toggle('dark');
  };

  return (
    <header className="h-16 bg-card border-b border-border flex items-center justify-between px-6 sticky top-0 z-10">
      <div>
        <h2 className="text-xl font-semibold">Tahun Ajaran Aktif: <span className="text-primary">{activeYear}</span></h2>
      </div>
      
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={toggleTheme}>
          <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        </Button>
        <Button variant="ghost" size="icon">
          <Bell className="h-5 w-5" />
        </Button>
        <div className="flex items-center gap-2 ml-2">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold uppercase">
            {adminData.name.charAt(0)}
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium leading-none">{adminData.name}</span>
            <span className="text-xs text-muted-foreground mt-1">{adminData.role}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
