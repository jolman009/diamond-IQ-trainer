import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { getUserTeams } from '@/services/teamService';
import { isSupabaseConfigured } from '@/lib/supabase';
import type { UserTeam } from '@/types/supabase';

/**
 * The team the user is looking at right now. People on more than one team
 * (a coach with Varsity and JV, a player on a school and a travel team) pick it
 * with the team switcher; pages like Coach and Leaderboard follow it.
 * The choice is remembered per user in this browser.
 */
interface ActiveTeamContextType {
  teams: UserTeam[];
  activeTeam: UserTeam | null;
  setActiveTeamId: (teamId: string) => void;
  refreshTeams: () => Promise<void>;
  isLoading: boolean;
}

const ActiveTeamContext = createContext<ActiveTeamContextType | undefined>(undefined);

const storageKey = (userId: string) => `diamondiq-active-team-${userId}`;

export const ActiveTeamProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [teams, setTeams] = useState<UserTeam[]>([]);
  const [activeTeamId, setActiveTeamIdState] = useState<string | null>(null);
  // Starts as loading so pages don't flash "no team" before the first fetch.
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);

  const refreshTeams = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setTeams([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    const list = await getUserTeams(user.id, false);
    setTeams(list);
    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    void refreshTeams();
    setActiveTeamIdState(user ? localStorage.getItem(storageKey(user.id)) : null);
  }, [user, refreshTeams]);

  const setActiveTeamId = useCallback(
    (teamId: string) => {
      setActiveTeamIdState(teamId);
      if (user) localStorage.setItem(storageKey(user.id), teamId);
    },
    [user]
  );

  // Fall back to the first team when nothing (or a team you left) is selected.
  const activeTeam = useMemo(
    () => teams.find((t) => t.team_id === activeTeamId) ?? teams[0] ?? null,
    [teams, activeTeamId]
  );

  const value = useMemo(
    () => ({ teams, activeTeam, setActiveTeamId, refreshTeams, isLoading }),
    [teams, activeTeam, setActiveTeamId, refreshTeams, isLoading]
  );

  return <ActiveTeamContext.Provider value={value}>{children}</ActiveTeamContext.Provider>;
};

export function useActiveTeam(): ActiveTeamContextType {
  const ctx = useContext(ActiveTeamContext);
  if (!ctx) throw new Error('useActiveTeam must be used inside ActiveTeamProvider');
  return ctx;
}
