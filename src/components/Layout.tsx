import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Zap,
  BarChart3,
  Search,
  LogOut,
  Trophy,
  User,
  Users,
  Shield,
  ClipboardCheck,
  ClipboardList,
  NotebookPen,
  Building2,
  Heart,
} from 'lucide-react';
import clsx from 'clsx';
import { DiamondIQLogo } from './DiamondIQLogo';
import { TeamSwitcher } from './TeamSwitcher';
import { MigrationPrompt } from './MigrationPrompt';
import { ReminderBanner } from './ReminderBanner';
import { ParentAccessDialog } from './ParentAccessDialog';
import { usePlayerReminders } from '@/hooks/usePlayerReminders';
import { useSendWaitingAnswers } from '@/hooks/useSendWaitingAnswers';
import { useAuth } from '@/contexts/AuthContext';
import { shouldPromptMigration } from '@/services/migrationService';
import { isSupabaseConfigured } from '@/lib/supabase';
import { roleLabel } from '@/utils/roles';
import type { UserRole } from '@/types/auth';

const ROLE_BADGE_CLASSES: Record<UserRole, string> = {
  admin: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  coach: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  player: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
  parent: 'bg-violet-500/15 text-violet-300 border-violet-400/30',
};

const RoleBadge: React.FC<{ role: UserRole | null | undefined }> = ({ role }) => (
  <span
    className={clsx(
      'inline-block px-2 py-0.5 rounded-full border text-xs font-semibold',
      role ? ROLE_BADGE_CLASSES[role] : 'bg-white/5 text-gray-300 border-white/10'
    )}
  >
    {roleLabel(role)}
  </span>
);

/** Number of assignments due soon, on the Assignments tab. */
const ReminderCount: React.FC<{ count: number; floating?: boolean }> = ({ count, floating }) => (
  <span
    aria-label={`${count} due soon`}
    className={clsx(
      'min-w-[1.25rem] h-5 px-1 rounded-full bg-amber-500 text-black text-xs font-bold flex items-center justify-center',
      floating ? 'absolute -top-1.5 -right-2.5' : 'ml-auto'
    )}
  >
    {count}
  </span>
);

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const { user, logout } = useAuth();
  const [showMigration, setShowMigration] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showParentAccess, setShowParentAccess] = useState(false);
  const { reminders, visible: visibleReminders, dismiss: dismissReminder } = usePlayerReminders();
  useSendWaitingAnswers();
  // Not on the assignment pages themselves: the player is already there.
  const showReminderBanner = !location.pathname.startsWith('/assignments');

  // Check for migration prompt on mount
  useEffect(() => {
    if (user && isSupabaseConfigured && shouldPromptMigration(user.id)) {
      setShowMigration(true);
    }
  }, [user]);

  const handleMigrationComplete = () => {
    setShowMigration(false);
  };

  const role = user?.role;
  const roleItems = [
    ...(role === 'admin' ? [{ name: 'Admin', path: '/admin', icon: Shield }] : []),
    ...(role === 'coach' || role === 'admin'
      ? [
          { name: 'Coach', path: '/coach', icon: ClipboardList },
          { name: 'Practice plans', path: '/coach/plans', icon: NotebookPen },
          { name: 'Club', path: '/club', icon: Building2 },
        ]
      : []),
  ];

  const teamsItem = { name: 'Teams', path: '/teams', icon: Users };
  const isParent = role === 'parent';
  // Players can give a parent read-only access from the account area.
  const canShareWithParent = isSupabaseConfigured && role === 'player';
  const navItems = isParent
    ? [
        // Parents follow their players; they can still try the drills themselves.
        { name: 'My players', mobileName: 'Players', path: '/parent', icon: Heart },
        { name: 'Scenarios', path: '/scenarios', icon: Search },
        { name: 'Training', path: '/drill', icon: Zap },
      ]
    : [
        ...(isSupabaseConfigured ? roleItems : []),
        // "Assigned" is the shorter label under the phone tab icon.
        ...(isSupabaseConfigured
          ? [{ name: 'Assignments', mobileName: 'Assigned', path: '/assignments', icon: ClipboardCheck }]
          : []),
        { name: 'Scenarios', path: '/scenarios', icon: Search },
        { name: 'Training', path: '/drill', icon: Zap },
        { name: 'Progress', path: '/progress', icon: BarChart3 },
        ...(isSupabaseConfigured ? [
          { name: 'Leaderboard', path: '/leaderboard', icon: Trophy },
          teamsItem,
        ] : []),
      ];

  // The phone tab bar has room for about six tabs, so role pages (Admin, Coach)
  // and Teams live in the Account menu there instead.
  const menuItems = isSupabaseConfigured && !isParent ? [...roleItems, teamsItem] : [];
  const mobileNavItems = navItems.filter((item) => !menuItems.includes(item));

  const handleLogout = () => {
    void logout();
    setShowUserMenu(false);
  };

  // A nav item is active on its own page and the pages under it, unless a
  // more specific item matches (Practice plans under Coach).
  const onPath = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);
  const isActive = (path: string) =>
    onPath(path) &&
    !navItems.some((item) => item.path !== path && item.path.startsWith(`${path}/`) && onPath(item.path));

  return (
    <div className="flex h-screen w-full bg-background text-white overflow-hidden">
      {/* Desktop Sidebar */}
      {/* The sidebar scrolls on short windows so Sign Out is always reachable. */}
      <aside className="no-print w-64 shrink-0 glass hidden md:flex flex-col border-r border-white/10 overflow-y-auto">
        <Link to="/" className="px-6 pt-6 pb-2 flex items-center" aria-label="Diamond IQ home">
          <DiamondIQLogo variant="horizontal" height={56} />
        </Link>

        <nav className="flex-1 px-4 py-6 space-y-2 shrink-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={clsx(
                  'flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200',
                  active
                    ? 'nav-active text-primary'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.name}</span>
                {item.path === '/assignments' && reminders.length > 0 && (
                  <ReminderCount count={reminders.length} />
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Info & Logout */}
        {user && (
          <div className="p-4 border-t border-white/10">
            <div className="bg-surface/50 p-4 rounded-xl border border-white/5">
              <p className="text-xs text-gray-400">Signed in as</p>
              <p className="text-sm font-semibold text-white truncate mt-1">
                {user.email}
              </p>
              {canShareWithParent && (
                <button
                  onClick={() => setShowParentAccess(true)}
                  className="flex items-center space-x-1.5 mt-2 text-xs font-medium text-violet-300 hover:text-violet-200 transition-colors"
                >
                  <Heart className="w-3.5 h-3.5" />
                  <span>Share with a parent</span>
                </button>
              )}
              <div className="mt-2">
                <RoleBadge role={user.role} />
              </div>
              {isSupabaseConfigured && <TeamSwitcher className="mt-3" />}
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 mt-3 text-sm text-gray-400 hover:text-white transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative">
        <div className="no-print absolute inset-0 bg-radial-gradient pointer-events-none" />
        <div className="relative z-10">
          {/* Mobile Header */}
          <div className="no-print md:hidden relative flex items-center justify-center p-4 border-b border-white/10">
            <Link to="/" aria-label="Diamond IQ home">
              <DiamondIQLogo variant="horizontal" height={36} />
            </Link>
            {user && (
              <div className="absolute right-4">
                <RoleBadge role={user.role} />
              </div>
            )}
          </div>

          {/* Page Content - extra bottom padding on mobile for nav bar */}
          <div className="p-4 md:p-6 lg:p-8 pb-24 md:pb-8">
            {showReminderBanner && (
              <ReminderBanner reminders={visibleReminders} onDismiss={dismissReminder} />
            )}
            {children}
          </div>
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="no-print md:hidden fixed bottom-0 left-0 right-0 glass-dark border-t border-white/10 z-50">
        <div className="flex items-center justify-around py-2 px-1">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={clsx(
                  'flex flex-col items-center justify-center py-2 px-3 rounded-xl transition-all duration-200 min-w-[60px]',
                  active
                    ? 'text-primary'
                    : 'text-gray-400'
                )}
              >
                <span className="relative">
                  <Icon className={clsx('w-6 h-6', active && 'drop-shadow-[0_0_8px_rgba(6,182,212,0.5)]')} />
                  {item.path === '/assignments' && reminders.length > 0 && (
                    <ReminderCount count={reminders.length} floating />
                  )}
                </span>
                <span className="text-xs mt-1 font-medium">
                  {'mobileName' in item ? item.mobileName : item.name}
                </span>
              </Link>
            );
          })}

          {/* User/Profile Button */}
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className={clsx(
              'flex flex-col items-center justify-center py-2 px-3 rounded-xl transition-all duration-200 min-w-[60px]',
              showUserMenu ? 'text-primary' : 'text-gray-400'
            )}
          >
            <User className="w-6 h-6" />
            <span className="text-xs mt-1 font-medium">Account</span>
          </button>
        </div>

        {/* Mobile User Menu Popup */}
        {showUserMenu && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setShowUserMenu(false)}
            />
            <div className="absolute bottom-full left-0 right-0 mb-2 mx-4 glass-dark rounded-xl border border-white/10 p-4 z-50 max-h-[70vh] overflow-y-auto">
              {user && (
                <>
                  <p className="text-xs text-gray-400">Signed in as</p>
                  <p className="text-sm font-semibold text-white truncate mt-1">
                    {user.email}
                  </p>
                  {canShareWithParent && (
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        setShowParentAccess(true);
                      }}
                      className="flex items-center space-x-2 mt-3 w-full py-2 px-3 rounded-lg bg-violet-500/10 text-violet-200 hover:bg-violet-500/20 transition-colors"
                    >
                      <Heart className="w-4 h-4" />
                      <span>Share with a parent</span>
                    </button>
                  )}
                  <div className="mt-2">
                    <RoleBadge role={user.role} />
                  </div>
                  {isSupabaseConfigured && <TeamSwitcher className="mt-3" />}
                  {menuItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setShowUserMenu(false)}
                        className={clsx(
                          'flex items-center space-x-2 mt-3 w-full py-2 px-3 rounded-lg transition-colors',
                          isActive(item.path)
                            ? 'bg-primary/15 text-primary'
                            : 'bg-white/5 text-white hover:bg-white/10'
                        )}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.name} page</span>
                      </Link>
                    );
                  })}
                  <button
                    onClick={handleLogout}
                    className="flex items-center space-x-2 mt-4 w-full py-2 px-3 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </nav>

      {canShareWithParent && (
        <ParentAccessDialog open={showParentAccess} onClose={() => setShowParentAccess(false)} />
      )}

      {/* Migration Prompt */}
      {user && (
        <MigrationPrompt
          open={showMigration}
          userId={user.id}
          onComplete={handleMigrationComplete}
        />
      )}
    </div>
  );
};

export default Layout;
