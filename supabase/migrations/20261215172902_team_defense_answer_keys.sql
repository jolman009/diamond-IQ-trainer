-- Answer keys for the 18 team defense scenarios added to the starter dataset
-- (singles, extra-base hits, sacrifice fly to left, shallow pop flies, wheel play).
-- Same rows as `pnpm db:answer-keys` prints for these scenarios; each answer id
-- is the scenario id plus -best, -ok or -bad.
insert into private.scenario_keys
  (scenario_id, best_id, ok_id, bad_id, category, sport, level, position, title)
select v.id, v.id || '-best', v.id || '-ok', v.id || '-bad', v.category, v.sport, v.level, v.position, v.title
from (
  values
    ('single-lf-empty', 'cutoff-relay', 'baseball', 'high-school', 'rf', 'Single to Left, Bases Empty'),
    ('single-cf-empty', 'cutoff-relay', 'baseball', 'high-school', 'p', 'Single to Center, Bases Empty'),
    ('single-rf-empty', 'cutoff-relay', 'softball', 'high-school', '2b', 'Single to Right, Bases Empty'),
    ('single-cf-r1', 'cutoff-relay', 'softball', 'high-school', 'cf', 'Single to Center, Runner on First'),
    ('single-lf-r2', 'cutoff-relay', 'baseball', 'high-school', 'lf', 'Single to Left, Runner on Second'),
    ('single-cf-r2', 'cutoff-relay', 'softball', 'high-school', '1b', 'Single to Center, Runner on Second'),
    ('double-lf-line-empty', 'cutoff-relay', 'baseball', 'high-school', 'ss', 'Double Down the Left Field Line, Bases Empty'),
    ('double-rf-line-empty', 'cutoff-relay', 'softball', 'high-school', '1b', 'Double Down the Right Field Line, Bases Empty'),
    ('double-lf-line-runners', 'cutoff-relay', 'baseball', 'college', 'p', 'Double Down the Left Field Line, Runner on First'),
    ('double-lc-gap-runners', 'cutoff-relay', 'softball', 'college', '2b', 'Double to the Left-Center Gap, Runner on First'),
    ('double-rc-gap-runners', 'cutoff-relay', 'baseball', 'college', 'lf', 'Double to the Right-Center Gap, Runner on First'),
    ('double-rf-line-runners', 'cutoff-relay', 'softball', 'college', 'rf', 'Double Down the Right Field Line, Runner on First'),
    ('fly-lf-r3', 'runner-3b', 'softball', 'high-school', '3b', 'Fly Ball to Left, Runner on Third, Less Than Two Outs'),
    ('pop-shallow-rf', 'pop-up-priority', 'softball', 'high-school', '2b', 'Pop Fly to Shallow Right, Runner on First'),
    ('pop-shallow-lf', 'pop-up-priority', 'baseball', 'high-school', 'lf', 'Pop Fly to Shallow Left, Bases Empty'),
    ('pop-shallow-cf', 'pop-up-priority', 'baseball', 'high-school', 'ss', 'Pop Fly to Shallow Center, Runner on First'),
    ('wheel-play', 'bunt-defense', 'baseball', 'college', '3b', 'Wheel Play: Bunt with Runners on 1st & 2nd'),
    ('wheel-fake-pickoff', 'bunt-defense', 'baseball', 'college', 'cf', 'Wheel Play Fake: Pick-off at Second Base')
) as v(id, category, sport, level, position, title)
on conflict (scenario_id) do update set
  best_id = excluded.best_id,
  ok_id = excluded.ok_id,
  bad_id = excluded.bad_id,
  category = excluded.category,
  sport = excluded.sport,
  level = excluded.level,
  position = excluded.position,
  title = excluded.title,
  updated_at = now();
