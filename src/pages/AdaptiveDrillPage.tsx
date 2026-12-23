import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Chip,
  Snackbar,
} from '@mui/material';
import { Flame, Cloud, CloudCheck, CloudOff } from 'lucide-react';
import { DrillPlayer } from '@/components/DrillPlayer';
import { FilterPanel } from '@/components/FilterPanel';
import { ScenarioV2, Sport, Level, Category, Position } from '@/types/scenario';
import { ScenarioFilter, createEmptyFilter } from '@/types/scenarioFilter';
import { createDrillSession } from '@/types/drillSession';
import { pickNextScenario, getDrillStats } from '@/utils/drillEngine';
import { filterScenarios, getUniqueValues } from '@/utils/filterScenarios';
import { plural } from '@/utils/labels';
import { STARTER_DATASET } from '@/data/starterDataset';
import { saveFilterToLocalStorage, loadFilterFromLocalStorage } from '@/utils/filterPersistence';
import { useDrillSession } from '@/hooks/useDrillSession';
import { syncService } from '@/services/syncService';
import { isSupabaseConfigured } from '@/lib/supabase';

/**
 * AdaptiveDrillPage Container
 *
 * Manages drill session with cloud sync support.
 * Falls back to localStorage when Supabase is not configured.
 */
export const AdaptiveDrillPage: React.FC = () => {
  const { session, isLoading, setSession, recordAnswer, refresh } = useDrillSession();
  const [currentScenario, setCurrentScenario] = useState<ScenarioV2 | null>(null);
  // Goes up with every scenario shown, even when the same one comes up twice.
  const [round, setRound] = useState(0);
  const [filter, setFilter] = useState<ScenarioFilter>(loadFilterFromLocalStorage);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Get filtered scenarios based on current filter
  const filteredScenarios = useMemo(
    () => filterScenarios(STARTER_DATASET.scenarios, filter),
    [filter]
  );

  useEffect(() => syncService.onSyncStatusChange(setIsSyncing), []);

  // Pick a scenario when the session loads, the player moves on, or the
  // filter changes. (Answers update the session in place, so the scenario
  // stays put while the player reads the reveal.)
  useEffect(() => {
    if (!session) return;
    setCurrentScenario(pickNextScenario(filteredScenarios, session));
    setRound((r) => r + 1);
  }, [session, filteredScenarios]);

  // Save filter to localStorage when it changes
  useEffect(() => saveFilterToLocalStorage(filter), [filter]);

  const handleResetClick = () => {
    setResetDialogOpen(true);
  };

  const handleResetConfirm = async () => {
    try {
      await syncService.reset();
      const newSession = createDrillSession('local-session');
      setSession(newSession);
      syncService.saveToLocalStorage(newSession);
    } catch (error) {
      console.error('Failed to reset session:', error);
      setSyncError('Failed to reset session. Please try again.');
    }
    setResetDialogOpen(false);
  };

  const handleResetCancel = () => {
    setResetDialogOpen(false);
  };

  const stats = getDrillStats(filteredScenarios, session ?? createDrillSession('local-session'));

  // Resetting clears everything, not only what the filter shows.
  const allStats = resetDialogOpen
    ? getDrillStats(STARTER_DATASET.scenarios, session ?? createDrillSession('local-session'))
    : stats;

  const syncStatus = isSyncing
    ? { icon: <Cloud size={16} />, label: 'Saving…' }
    : syncService.isOffline()
      ? { icon: <CloudOff size={16} />, label: 'Saved on this device' }
      : { icon: <CloudCheck size={16} />, label: 'Saved' };

  // Get unique values for filter dropdowns
  const sports = getUniqueValues(STARTER_DATASET.scenarios, 'sport') as Sport[];
  const levels = getUniqueValues(STARTER_DATASET.scenarios, 'level') as Level[];
  const categories = getUniqueValues(STARTER_DATASET.scenarios, 'category') as Category[];
  const positions = getUniqueValues(STARTER_DATASET.scenarios, 'position') as Position[];

  if (isLoading) {
    return (
      <Box sx={{ maxWidth: 'lg', mx: 'auto', py: 4 }}>
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <Typography color="textSecondary">Loading your session…</Typography>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 'lg', mx: 'auto' }}>
      {/* Page Header */}
      <Box sx={{ mb: { xs: 2, md: 3 }, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            IQ Training
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Sharpen your baseball instincts with spaced repetition drills.
          </Typography>
        </Box>
        {/* Sync Status Indicator */}
        {isSupabaseConfigured && (
          <Chip
            icon={syncStatus.icon}
            label={syncStatus.label}
            size="small"
            variant="outlined"
            sx={{ opacity: 0.75, flexShrink: 0 }}
          />
        )}
      </Box>

      {/* Filter Panel */}
      <FilterPanel
        filter={filter}
        onFilterChange={setFilter}
        sports={sports}
        levels={levels}
        categories={categories}
        positions={positions}
        scenarioCount={filteredScenarios.length}
      />

      {/* Session stats: one slim row, so the question stays near the top on phones */}
      <Card sx={{ mb: { xs: 2, md: 3 } }}>
        <CardContent
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 1,
            py: 1.5,
            '&:last-child': { pb: 1.5 },
          }}
        >
          {[
            {
              label: 'Streak',
              value: stats.currentStreak,
              icon:
                stats.currentStreak > 0 ? <Flame size={18} color="#ff6b35" aria-hidden /> : null,
            },
            { label: 'Best streak', value: stats.bestStreak },
            { label: 'Accuracy', value: `${(stats.correctRate * 100).toFixed(0)}%` },
            {
              label: 'Scenarios seen',
              value: `${stats.scenariosSeen}/${filteredScenarios.length}`,
            },
          ].map((stat) => (
            <Box key={stat.label} sx={{ textAlign: 'center', flex: 1, minWidth: 0 }}>
              <Box
                sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}
              >
                {stat.icon}
                <Typography component="span" sx={{ fontWeight: 700, fontSize: '1.1rem' }}>
                  {stat.value}
                </Typography>
              </Box>
              <Typography
                variant="caption"
                color="textSecondary"
                sx={{ display: 'block', lineHeight: 1.2 }}
              >
                {stat.label}
              </Typography>
            </Box>
          ))}
        </CardContent>
      </Card>

      {/* No Scenarios Alert */}
      {!currentScenario && (
        <Alert severity="info" sx={{ mb: 3 }}>
          <Typography variant="body2" sx={{ mb: 1 }}>
            No scenarios match these filters.
          </Typography>
          <Button variant="outlined" size="small" onClick={() => setFilter(createEmptyFilter())}>
            Clear all filters
          </Button>
        </Alert>
      )}

      {/* Drill Player */}
      {currentScenario && (
        <DrillPlayer
          scenario={currentScenario}
          round={round}
          onAnswered={(quality, details) => recordAnswer(currentScenario.id, quality, details)}
          onNext={refresh}
          currentStreak={stats.currentStreak}
          waitForStart
        />
      )}

      {/* Reset Session Button */}
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <Button variant="text" color="inherit" onClick={handleResetClick} sx={{ fontWeight: 600, textDecoration: 'underline' }}>
          Reset Session
        </Button>
      </Box>

      {/* Reset Confirmation Dialog */}
      <Dialog open={resetDialogOpen} onClose={handleResetCancel}>
        <DialogTitle>Reset Session?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This will clear all your progress, including {plural(allStats.totalAttempts, 'attempt')},{' '}
            {plural(allStats.scenariosSeen, 'scenario')} seen, and your best streak of{' '}
            {allStats.bestStreak}. This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleResetCancel} color="inherit">
            Cancel
          </Button>
          <Button onClick={() => void handleResetConfirm()} color="error" variant="contained">
            Reset
          </Button>
        </DialogActions>
      </Dialog>

      {/* Sync Error Snackbar */}
      <Snackbar
        open={!!syncError}
        autoHideDuration={5000}
        onClose={() => setSyncError(null)}
        message={syncError}
      />
    </Box>
  );
};
