import React, { useState } from 'react';
import {
  Card,
  CardContent,
  Stack,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Chip,
  Box,
  Collapse,
  Typography,
  useMediaQuery,
  type SelectChangeEvent,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ScenarioFilter, createEmptyFilter, isFilterActive } from '@/types/scenarioFilter';
import { levelLabel, plural, positionLabel, titleCase } from '@/utils/labels';
import { Sport, Level, Category, Position } from '@/types/scenario';

interface FilterPanelProps {
  filter: ScenarioFilter;
  onFilterChange: (filter: ScenarioFilter) => void;
  sports: Sport[];
  levels: Level[];
  categories: Category[];
  positions: Position[];
  scenarioCount: number;
}

/**
 * FilterPanel Component
 *
 * Provides UI for filtering scenarios by:
 * - Sport (baseball, softball)
 * - Level (8u, 10u, 12u, high-school, college)
 * - Category (bases-empty, bases-loaded, etc.)
 * - Position (pitcher, catcher, infield, outfield)
 *
 * On phones the dropdowns are tucked behind a Filters button, so the drill
 * itself is near the top of the screen.
 *
 * Multi-select dropdowns with visual feedback on active filters.
 */
export const FilterPanel: React.FC<FilterPanelProps> = ({
  filter,
  onFilterChange,
  sports,
  levels,
  categories,
  positions,
  scenarioCount,
}) => {
  const handleSportChange = (event: SelectChangeEvent<Sport[]>) => {
    const selectedSports = event.target.value;
    onFilterChange({
      ...filter,
      sports: Array.isArray(selectedSports) ? selectedSports : [selectedSports as Sport],
    });
  };

  const handleLevelChange = (event: SelectChangeEvent<Level[]>) => {
    const selectedLevels = event.target.value;
    onFilterChange({
      ...filter,
      levels: Array.isArray(selectedLevels) ? selectedLevels : [selectedLevels as Level],
    });
  };

  const handleCategoryChange = (event: SelectChangeEvent<Category[]>) => {
    const selectedCategories = event.target.value;
    onFilterChange({
      ...filter,
      categories: Array.isArray(selectedCategories)
        ? selectedCategories
        : [selectedCategories as Category],
    });
  };

  const handlePositionChange = (event: SelectChangeEvent<Position[]>) => {
    const selectedPositions = event.target.value;
    onFilterChange({
      ...filter,
      positions: Array.isArray(selectedPositions)
        ? selectedPositions
        : [selectedPositions as Position],
    });
  };

  const handleResetFilters = () => {
    onFilterChange(createEmptyFilter());
  };

  const active = isFilterActive(filter);
  const activeCount =
    filter.sports.length +
    filter.levels.length +
    filter.categories.length +
    filter.positions.length;

  const isPhone = useMediaQuery(useTheme().breakpoints.down('sm'));
  const [open, setOpen] = useState(false);
  const showControls = !isPhone || open;

  return (
    <Card sx={{ mb: { xs: 2, md: 3 } }}>
      <CardContent sx={{ py: { xs: 1.5, sm: 2 }, '&:last-child': { pb: { xs: 1.5, sm: 2 } } }}>
        <Stack spacing={2}>
          {/* Header */}
          <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
            <Box>
              <Typography
                variant="h6"
                sx={{ fontWeight: 600, fontSize: { xs: '1rem', sm: '1.25rem' } }}
              >
                Filter scenarios
              </Typography>
              <Typography variant="caption" color="textSecondary">
                {plural(scenarioCount, 'scenario')} available{active ? ' (filtered)' : ''}
              </Typography>
            </Box>
            {isPhone && (
              <Button
                size="small"
                variant="outlined"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                endIcon={open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              >
                {activeCount > 0 ? `Filters (${activeCount})` : 'Filters'}
              </Button>
            )}
          </Stack>

          {/* Filter Controls */}
          <Collapse in={showControls} unmountOnExit>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ pt: 1 }}>
              {/* Sport Filter */}
              <FormControl sx={{ minWidth: 150, flex: 1 }}>
                <InputLabel>Sport</InputLabel>
                <Select
                  multiple
                  value={filter.sports}
                  onChange={handleSportChange}
                  label="Sport"
                  renderValue={(selected) =>
                    selected.length === 0 ? 'All' : `${selected.length} selected`
                  }
                >
                  {sports.map((sport) => (
                    <MenuItem key={sport} value={sport}>
                      {sport.charAt(0).toUpperCase() + sport.slice(1)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* Level Filter */}
              <FormControl sx={{ minWidth: 150, flex: 1 }}>
                <InputLabel>Level</InputLabel>
                <Select
                  multiple
                  value={filter.levels}
                  onChange={handleLevelChange}
                  label="Level"
                  renderValue={(selected) =>
                    selected.length === 0 ? 'All' : `${selected.length} selected`
                  }
                >
                  {levels.map((level) => (
                    <MenuItem key={level} value={level}>
                      {levelLabel(level)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* Category Filter */}
              <FormControl sx={{ minWidth: 150, flex: 1 }}>
                <InputLabel>Category</InputLabel>
                <Select
                  multiple
                  value={filter.categories}
                  onChange={handleCategoryChange}
                  label="Category"
                  renderValue={(selected) =>
                    selected.length === 0 ? 'All' : `${selected.length} selected`
                  }
                >
                  {categories.map((category) => (
                    <MenuItem key={category} value={category}>
                      {titleCase(category)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* Position Filter */}
              <FormControl sx={{ minWidth: 150, flex: 1 }}>
                <InputLabel>Position</InputLabel>
                <Select
                  multiple
                  value={filter.positions}
                  onChange={handlePositionChange}
                  label="Position"
                  renderValue={(selected) =>
                    selected.length === 0 ? 'All' : `${selected.length} selected`
                  }
                >
                  {positions.map((position) => (
                    <MenuItem key={position} value={position}>
                      {positionLabel(position)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
          </Collapse>

          {/* Active Filters Display */}
          {active && (
            <Box>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {filter.sports.map((sport) => (
                  <Chip
                    key={sport}
                    label={titleCase(sport)}
                    size="small"
                    color="primary"
                    variant="outlined"
                  />
                ))}
                {filter.levels.map((level) => (
                  <Chip
                    key={level}
                    label={levelLabel(level)}
                    size="small"
                    color="primary"
                    variant="outlined"
                  />
                ))}
                {filter.categories.map((category) => (
                  <Chip
                    key={category}
                    label={titleCase(category)}
                    size="small"
                    color="primary"
                    variant="outlined"
                  />
                ))}
                {filter.positions.map((position) => (
                  <Chip
                    key={position}
                    label={positionLabel(position)}
                    size="small"
                    color="primary"
                    variant="outlined"
                  />
                ))}
              </Stack>
            </Box>
          )}

          {/* Reset Button */}
          {active && (
            <Button variant="outlined" size="small" onClick={handleResetFilters}>
              Clear All Filters
            </Button>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
};
