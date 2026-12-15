import { useMemo } from 'react';
import { useActiveTeam } from '@/contexts/ActiveTeamContext';
import type { UserTeam } from '@/types/supabase';

/**
 * The teams the user coaches (team owner or admin), and the one to show:
 * the team switcher's team if it's one of them, otherwise the first.
 */
export function useCoachedTeam(): { teams: UserTeam[]; team: UserTeam | null; isLoading: boolean } {
  const { teams, activeTeam, isLoading } = useActiveTeam();
  return useMemo(() => {
    const coached = teams.filter((t) => t.user_role === 'owner' || t.user_role === 'admin');
    const team = coached.find((t) => t.team_id === activeTeam?.team_id) ?? coached[0] ?? null;
    return { teams: coached, team, isLoading };
  }, [teams, activeTeam, isLoading]);
}
