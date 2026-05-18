import { NavLink } from 'react-router-dom';
import {
  Database,
  Users,
  ClipboardEdit,
  Save,
  Settings as SettingsIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const ITEMS = [
  { to: '/master-data', label: 'Master Data', icon: Database },
  { to: '/patients', label: 'Patients', icon: Users },
  { to: '/results', label: 'Result Entry', icon: ClipboardEdit },
  { to: '/backup', label: 'Backup & Restore', icon: Save },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

export default function Sidebar() {
  return (
    <aside className="w-60 bg-sidebar text-sidebar-text border-r border-sidebar-border hidden md:flex flex-col min-h-screen">
      <div className="px-4 py-4 font-bold text-white border-b border-sidebar-border">
        Sheli's DMS
      </div>
      <nav className="flex-1 px-2 py-3 space-y-0.5">
        {ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium border-l-4 transition-colors',
                isActive
                  ? 'bg-slate-800 text-sidebar-textActive border-primary'
                  : 'hover:bg-slate-800/50 hover:text-white border-transparent text-sidebar-text',
              )
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="flex-1 truncate">{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="p-3 text-[10px] text-slate-500 border-t border-sidebar-border">
        Offline · Local-only
      </div>
    </aside>
  );
}
