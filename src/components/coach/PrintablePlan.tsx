import React from 'react';
import { getDrill } from '@/data/practiceDrills';
import { STARTER_DATASET } from '@/data/starterDataset';
import { PLAN_BLOCK_LABEL, type PlanBlock } from '@/types/practicePlan';
import { blockStarts, clockLabel, totalMinutes } from '@/utils/practicePlanEngine';
import { situationLabel } from '@/utils/teamInsights';
import { practiceDateLabel } from '@/services/practicePlanService';

const scenarioById = new Map(STARTER_DATASET.scenarios.map((s) => [s.id, s]));

interface Props {
  teamName: string;
  title: string;
  practiceDate: string | null;
  durationMin: number;
  focus: string[];
  blocks: PlanBlock[];
  note: string;
}

/**
 * The practice plan as a printed sheet. Hidden on screen; shown instead of
 * the app when printing (see .print-only in index.css).
 */
export const PrintablePlan: React.FC<Props> = ({
  teamName,
  title,
  practiceDate,
  durationMin,
  focus,
  blocks,
  note,
}) => {
  const starts = blockStarts(blocks);
  const equipment = [
    ...new Set(blocks.flatMap((b) => getDrill(b.drillId)?.equipment ?? [])),
  ];

  return (
    <div className="print-only print-sheet">
      <h1>{title}</h1>
      <div className="print-meta">
        {[teamName, practiceDateLabel(practiceDate), `${totalMinutes(blocks) || durationMin} minutes`]
          .filter(Boolean)
          .join(' · ')}
        {focus.length > 0 && (
          <div>
            <strong>Focus:</strong> {focus.map(situationLabel).join(', ')}
          </div>
        )}
        {equipment.length > 0 && (
          <div>
            <strong>Equipment:</strong> {equipment.join(', ')}
          </div>
        )}
        {note && <div>{note}</div>}
      </div>

      {blocks.map((block, i) => {
        const drill = getDrill(block.drillId);
        const start = starts[i] ?? 0;
        const scenarios = (block.scenarioIds ?? []).map((id) => scenarioById.get(id)).filter((s) => !!s);
        return (
          <div key={block.id} className="print-block">
            <div>
              <div className="print-time">
                {clockLabel(start)}–{clockLabel(start + block.minutes)}
              </div>
              <div className="print-small">
                {block.minutes} min · {PLAN_BLOCK_LABEL[block.kind]}
              </div>
            </div>
            <div>
              <h2>
                {block.title}
                {block.category ? ` (${situationLabel(block.category)})` : ''}
              </h2>
              {drill && <div>{drill.setup}</div>}
              {drill && (
                <ul className="print-small">
                  {drill.coachingPoints.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}
              {scenarios.length > 0 && (
                <ul className="print-small">
                  {scenarios.map((s) => (
                    <li key={s.id}>
                      <strong>{s.title}.</strong> {s.question} <em>Best play: {s.best.label}.</em>
                    </li>
                  ))}
                </ul>
              )}
              {block.notes && (
                <div className="print-small">
                  <strong>Notes:</strong> {block.notes}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
