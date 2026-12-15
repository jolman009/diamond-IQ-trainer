import React from 'react';
import { Box, useTheme } from '@mui/material';
import { Sport, Position, AnswerAnimation, AnimationLocation, RunnerMovement } from '@/types/scenario';

interface BaseballFieldProps {
  sport: Sport;
  runners: ('1b' | '2b' | '3b')[];
  highlightPosition?: Position;
  animate?: boolean;
  ballLocation?: Position | AnimationLocation;
  animationConfig?: AnswerAnimation;
}

/**
 * BaseballField Component
 * 
 * Renders a 2D SVG representation of a baseball/softball field.
 * Visualizes:
 * - The field layout (infield/outfield)
 * - Occupied bases (red) vs empty bases (white)
 * - The player's position (highlighted with label)
 */
export const BaseballField: React.FC<BaseballFieldProps> = ({
  sport,
  runners,
  highlightPosition,
  animate = false,
  ballLocation,
  animationConfig,
}) => {
  const theme = useTheme();
  
  const isOccupied = (base: '1b' | '2b' | '3b') => runners.includes(base);

  // Coordinates for positions (0-100 scale)
  const getPositionCoords = (pos: Position) => {
    switch (pos) {
      case 'c': return { x: 50, y: 82 };
      case 'p': return { x: 50, y: 55 };
      case '1b': return { x: 73, y: 53 };
      case '2b': return { x: 60, y: 40 };
      case '3b': return { x: 27, y: 53 };
      case 'ss': return { x: 40, y: 40 };
      case 'lf': return { x: 20, y: 20 };
      case 'cf': return { x: 50, y: 10 };
      case 'rf': return { x: 80, y: 20 };
      default: return null;
    }
  };

  // Helper to get coordinates for any key (position, base, or zone)
  const getCoords = (key: AnimationLocation) => {
    // Check standard positions first
    const posCoords = getPositionCoords(key as Position);
    if (posCoords) return posCoords;

    // Check bases and special zones
    switch (key) {
      case 'home': return { x: 50, y: 85 };
      case '1base': return { x: 80, y: 55 };
      case '2base': return { x: 50, y: 25 };
      case '3base': return { x: 20, y: 55 };
      // Bunt zones on foul lines (between home and bases)
      case 'bunt-1b': return { x: 65, y: 70 };
      case 'bunt-3b': return { x: 35, y: 70 };
      // Backup positions (between foul line and mound)
      case 'bunt-1b-inside': return { x: 57, y: 65 };
      case 'bunt-3b-inside': return { x: 43, y: 65 };
      // Behind the bases in foul territory (for backing up plays)
      case 'backup-3b': return { x: 12, y: 48 };
      case 'backup-1b': return { x: 88, y: 48 };
      // Outfield backup positions for bunt coverage
      case 'backup-rf-foul': return { x: 90, y: 45 }; // RF: 20-30ft behind 1B on foul line
      case 'backup-lf-foul': return { x: 10, y: 45 }; // LF: 20-30ft behind 3B on foul line
      case 'backup-cf-shallow': return { x: 50, y: 18 }; // CF: shallow behind 2B area
      // Where a hit lands or is fielded in the outfield
      case 'lf-front': return { x: 24, y: 28 };
      case 'cf-front': return { x: 50, y: 14 };
      case 'rf-front': return { x: 76, y: 28 };
      case 'shallow-lf': return { x: 30, y: 34 };
      case 'shallow-cf': return { x: 50, y: 16 };
      case 'shallow-rf': return { x: 70, y: 34 };
      case 'lf-corner': return { x: 11, y: 24 };
      case 'rf-corner': return { x: 89, y: 24 };
      case 'lc-gap': return { x: 35, y: 11 };
      case 'rc-gap': return { x: 65, y: 11 };
      // Cutoff spots on a single (between the outfielder and the base named last)
      case 'cutoff-lf-2b': return { x: 38, y: 27 };
      case 'cutoff-cf-2b': return { x: 41, y: 21 };
      case 'cutoff-rf-2b': return { x: 62, y: 27 };
      case 'cutoff-cf-3b': return { x: 37, y: 33 };
      case 'cutoff-rf-3b': return { x: 48, y: 41 };
      case 'cutoff-lf-home': return { x: 34, y: 50 };
      case 'cutoff-cf-home': return { x: 50, y: 48 };
      case 'cutoff-rf-home': return { x: 63, y: 55 };
      // Relay and trail spots on an extra-base hit
      case 'relay-lf-line': return { x: 19, y: 36 };
      case 'relay-lc': return { x: 34, y: 24 };
      case 'relay-rc': return { x: 66, y: 24 };
      case 'relay-rf-line': return { x: 81, y: 36 };
      case 'trail-lf-line': return { x: 25, y: 45 };
      case 'trail-lc': return { x: 33, y: 34 };
      case 'trail-rc': return { x: 62, y: 33 };
      case 'trail-rf-line': return { x: 75, y: 45 };
      // Backing up throws and other fielders
      case 'backup-home': return { x: 50, y: 96 };
      case 'backup-3b-deep': return { x: 5, y: 41 };
      case 'backup-3b-home': return { x: 30, y: 75 };
      case 'backup-2b-right': return { x: 63, y: 23 };
      case 'backup-2b-left': return { x: 37, y: 23 };
      case 'backup-cf-left': return { x: 42, y: 9 };
      case 'backup-cf-right': return { x: 58, y: 9 };
      case 'backup-lc': return { x: 26, y: 16 };
      case 'backup-rc': return { x: 74, y: 16 };
      case 'mound-2b-mid': return { x: 50, y: 41 };
      case 'trail-1b': return { x: 76, y: 67 };
      default: return { x: 50, y: 50 };
    }
  };

  // Resolve animation coordinates
  const animBallStart = animationConfig?.ballStart ? getCoords(animationConfig.ballStart) : null;
  const animBallEnd = animationConfig?.ballEnd ? getCoords(animationConfig.ballEnd) : null;

  const ballPos = ballLocation && ballLocation !== 'dh' ? getCoords(ballLocation) : null;
  const homePlatePos = { x: 50, y: 85 };

  // Field colors
  const grassColor = '#4caf50';
  const dirtColor = '#d7ccc8';
  const foulLineColor = 'white';
  const baseColor = 'white';
  const runnerColor = theme.palette.error.main;

  const allPositions: Position[] = ['p', 'c', '1b', '2b', '3b', 'ss', 'lf', 'cf', 'rf'];

  return (
    <Box sx={{ width: '100%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <svg key={`${animate ? 'animating' : 'static'}-${highlightPosition}`} viewBox="0 0 100 100" style={{ width: '100%', height: '100%', maxHeight: '100%', maxWidth: '100%', display: 'block', overflow: 'visible' }}>
        {/* Outfield Fence / Grass Area */}
        <path d="M 50 85 L 95 20 A 80 80 0 0 0 5 20 Z" fill={grassColor} />
        
        {/* Infield Dirt Area (Diamond shape) */}
        <path d="M 50 85 L 80 55 L 50 25 L 20 55 Z" fill={dirtColor} />
        
        {/* Grass Infield (Baseball specific usually, but looks nice for contrast) */}
        {sport === 'baseball' && (
           <path d="M 50 78 L 73 55 L 50 32 L 27 55 Z" fill={grassColor} />
        )}

        {/* Foul Lines */}
        <line x1="50" y1="85" x2="95" y2="20" stroke={foulLineColor} strokeWidth="0.5" />
        <line x1="50" y1="85" x2="5" y2="20" stroke={foulLineColor} strokeWidth="0.5" />

        {/* Bases */}
        {/* 2nd Base */}
        <rect x="48.5" y="23.5" width="3" height="3" fill={isOccupied('2b') ? runnerColor : baseColor} transform="rotate(45 50 25)">
          {isOccupied('2b') && animate && (
            <animate attributeName="opacity" values="1;0.2;1" dur="1s" repeatCount="indefinite" />
          )}
        </rect>
        
        {/* 3rd Base */}
        <rect x="18.5" y="53.5" width="3" height="3" fill={isOccupied('3b') ? runnerColor : baseColor} transform="rotate(45 20 55)">
          {isOccupied('3b') && animate && (
            <animate attributeName="opacity" values="1;0.2;1" dur="1s" repeatCount="indefinite" />
          )}
        </rect>
        
        {/* 1st Base */}
        <rect x="78.5" y="53.5" width="3" height="3" fill={isOccupied('1b') ? runnerColor : baseColor} transform="rotate(45 80 55)">
          {isOccupied('1b') && animate && (
            <animate attributeName="opacity" values="1;0.2;1" dur="1s" repeatCount="indefinite" />
          )}
        </rect>
        
        {/* Home Plate */}
        <path d="M 48.5 84 L 51.5 84 L 51.5 85.5 L 50 87 L 48.5 85.5 Z" fill={baseColor} />

        {/* Pitcher's Plate */}
        <rect x="49" y="54.5" width="2" height="0.5" fill="white" />

        {/* Animated Runners */}
        {animationConfig?.runnerMovements?.map((rm: RunnerMovement, idx: number) => {
          // Run the bases in order, so first-to-third goes by way of second.
          const basePath = ['1b', '2b', '3b', 'home'] as const;
          const baseCoords = {
            '1b': { x: 80, y: 55 },
            '2b': { x: 50, y: 25 },
            '3b': { x: 20, y: 55 },
            home: { x: 50, y: 85 },
          };
          const fromCoords = baseCoords[rm.from];
          const between = basePath.slice(basePath.indexOf(rm.from), basePath.indexOf(rm.to) + 1);
          const stops = (between.length > 1 ? between : [rm.from, rm.to]).map((b) => baseCoords[b]);
          return (
            <circle
              key={`runner-${idx}`}
              cx={fromCoords.x}
              cy={fromCoords.y}
              r="2"
              fill={runnerColor}
              stroke="white"
              strokeWidth="0.5"
            >
              {animate && (
                <>
                  <animate attributeName="cx" values={stops.map((s) => s.x).join(';')} dur="2s" fill="freeze" begin="0s" />
                  <animate attributeName="cy" values={stops.map((s) => s.y).join(';')} dur="2s" fill="freeze" begin="0s" />
                </>
              )}
            </circle>
          );
        })}

        {/* Static Ball Path (only if no animation active) */}
        {ballPos && !animBallEnd && (
          <line
            x1={homePlatePos.x}
            y1={homePlatePos.y}
            x2={ballPos.x}
            y2={ballPos.y}
            stroke="#FFD700"
            strokeWidth="0.5"
            strokeDasharray="2,2"
            opacity="0.6"
          />
        )}

        {/* All Players */}
        {allPositions.map((pos) => {
          const coords = getPositionCoords(pos);
          if (!coords) return null;
          
          // Check for movement animation
          const movement = animationConfig?.playerMovements?.find(m => m.position === pos);
          const targetCoords = movement ? getCoords(movement.target) : null;
          
          // Highlight if it's the main position OR if it's moving
          const isHighlighted = pos === highlightPosition || (animate && !!movement);

          return (
            <g key={pos}>
              <circle
                cx={coords.x}
                cy={coords.y}
                r={isHighlighted ? 4 : 2.5}
                fill={isHighlighted ? theme.palette.primary.main : '#e0e0e0'}
                stroke={isHighlighted ? 'white' : '#757575'}
                strokeWidth={isHighlighted ? 1 : 0.5}
              >
                {movement && targetCoords && animate && (
                  <>
                    <animate attributeName="cx" from={coords.x} to={targetCoords.x} dur="2s" fill="freeze" begin="0s" />
                    <animate attributeName="cy" from={coords.y} to={targetCoords.y} dur="2s" fill="freeze" begin="0s" />
                  </>
                )}
              </circle>
              <text
                x={coords.x}
                y={coords.y}
                dy=".35em"
                fontSize={isHighlighted ? 3 : 1.5}
                fill={isHighlighted ? 'white' : '#424242'}
                textAnchor="middle"
                fontWeight="bold"
                style={{ pointerEvents: 'none' }}
              >
                {movement && targetCoords && animate && (
                  <>
                    <animate attributeName="x" from={coords.x} to={targetCoords.x} dur="2s" fill="freeze" begin="0s" />
                    <animate attributeName="y" from={coords.y} to={targetCoords.y} dur="2s" fill="freeze" begin="0s" />
                  </>
                )}
                {pos.toUpperCase()}
              </text>
            </g>
          );
        })}

        {/* Animated Ball */}
        {animBallStart && animBallEnd && animate && (
          <circle
            cx={animBallStart.x}
            cy={animBallStart.y}
            r="1.5"
            fill="#FFD700"
            stroke="black"
            strokeWidth="0.2"
          >
            {/* Ball waits for players to arrive (2s), then throw is quick (0.5s) */}
            <animate attributeName="cx" from={animBallStart.x} to={animBallEnd.x} dur="0.5s" fill="freeze" begin="2s" />
            <animate attributeName="cy" from={animBallStart.y} to={animBallEnd.y} dur="0.5s" fill="freeze" begin="2s" />
          </circle>
        )}

        {/* Static Ball Indicator (fallback if no animation) */}
        {ballPos && (!animBallEnd || !animate) && (
          <circle 
            cx={ballPos.x} 
            cy={ballPos.y} 
            r="1.5" 
            fill="#FFD700" 
            stroke="black" 
            strokeWidth="0.2" 
          />
        )}
      </svg>
    </Box>
  );
};