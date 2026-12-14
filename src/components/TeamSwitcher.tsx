import React from 'react';
import { useActiveTeam } from '@/contexts/ActiveTeamContext';

/**
 * Sidebar / account-menu dropdown for picking the active team.
 * Hidden when the user is on no team.
 */
export const TeamSwitcher: React.FC<{ className?: string }> = ({ className }) => {
  const { teams, activeTeam, setActiveTeamId } = useActiveTeam();
  if (teams.length === 0 || !activeTeam) return null;

  return (
    <div className={className}>
      <label htmlFor="team-switcher" className="text-xs text-gray-400">
        Team
      </label>
      {teams.length === 1 ? (
        <p className="text-sm font-semibold text-white truncate mt-1">{activeTeam.team_name}</p>
      ) : (
        <select
          id="team-switcher"
          value={activeTeam.team_id}
          onChange={(e) => setActiveTeamId(e.target.value)}
          className="mt-1 w-full rounded-lg bg-surface border border-white/10 text-sm text-white px-2 py-1.5 focus:outline-none focus:border-primary"
        >
          {teams.map((t) => (
            <option key={t.team_id} value={t.team_id}>
              {t.team_name}
            </option>
          ))}
        </select>
      )}
    </div>
  );
};
