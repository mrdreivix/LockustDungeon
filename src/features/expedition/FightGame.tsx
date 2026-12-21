import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import {
  ABILITY_COOLDOWN_MS,
  ABILITY_HITS,
  activeMechanics,
  circleWave,
  clickDamage,
  comboMultiplier,
  COUNTER_MS,
  countsClick,
  fightRandom,
  fightStars,
  finishing,
  guardianPhase,
  guardianPlan,
  judge,
  JUDGED_HITS,
  nextCombo,
  quickShield,
  SHIELD_UP_MS,
  SHIELD_WARNING_MS,
  timingWindows,
  WEAK_POINT_HITS,
  weakPointAt,
  type Circle,
  type Judgement,
  type QuickFight,
} from '../../domain/expedition/fight';
import type { Stars } from '../../domain/expedition/rooms';
import type { KeyRarity } from '../../domain/keys';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { useFrameClock } from './clock';
import styles from './Expedition.module.css';

export interface FightResult {
  readonly won: boolean;
  readonly stars: Stars;
  readonly seconds: number;
}

/** How long the end of a fight is shown before the room moves on. */
const SHOW_END_MS = 1500;
const FLOAT_MS = 900;

interface Floater {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly text: string;
  readonly at: number;
  readonly tone: 'hit' | 'big' | 'miss';
}

/** Numbers that float up from where a hit landed. */
function useFloaters() {
  const [floaters, setFloaters] = useState<readonly Floater[]>([]);
  const nextId = useRef(0);
  const float = (text: string, x: number, y: number, tone: Floater['tone'] = 'hit') => {
    nextId.current += 1;
    const at = performance.now();
    const id = nextId.current;
    setFloaters((before) => [
      ...before.filter((floater) => at - floater.at < FLOAT_MS),
      { id, x, y, text, at, tone },
    ]);
  };
  return { floaters, float };
}

function Floaters({
  floaters,
  now,
}: {
  readonly floaters: readonly Floater[];
  readonly now: number;
}) {
  return (
    <>
      {floaters
        .filter((floater) => now - floater.at < FLOAT_MS)
        .map((floater) => (
          <span
            key={floater.id}
            className={cx(
              styles.floater,
              floater.tone === 'big' && styles.floaterBig,
              floater.tone === 'miss' && styles.floaterMiss,
            )}
            style={{ left: `${floater.x * 100}%`, top: `${floater.y * 100}%` }}
            aria-hidden="true"
          >
            {floater.text}
          </span>
        ))}
    </>
  );
}

function Meters({
  hp,
  maxHp,
  timeLeftMs,
  durationMs,
}: {
  readonly hp: number;
  readonly maxHp: number;
  readonly timeLeftMs: number;
  readonly durationMs: number;
}) {
  return (
    <>
      <p className={styles.gameStatus}>
        <span>{pl.lab.fight.life(Math.max(0, Math.round(hp)), maxHp)}</span>
        <span>{pl.lab.secondsLeft(Math.ceil(timeLeftMs / 1000))}</span>
      </p>
      <div className={styles.meter} aria-hidden="true">
        <span style={{ width: `${(Math.max(0, hp) / maxHp) * 100}%` }} />
      </div>
      <div className={cx(styles.meter, styles.timeMeter)} aria-hidden="true">
        <span style={{ width: `${(timeLeftMs / durationMs) * 100}%` }} />
      </div>
    </>
  );
}

/** Where on an element a pointer went down, 0…1 across and down. */
function where(event: PointerEvent, element: HTMLElement | null): [number, number] {
  const box = element?.getBoundingClientRect();
  if (!box || box.width === 0) return [0.5, 0.4];
  return [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
}

/**
 * A quick fight — the elite guard or a mimic: click as fast as steady clicks allow (a combo up
 * to ×3), but not while it holds up its shield, which throws the click back and breaks the combo.
 */
export function QuickFightGame({
  fight,
  emoji,
  name,
  strength,
  comboMs,
  onDone,
}: {
  readonly fight: QuickFight;
  readonly emoji: string;
  readonly name: string;
  readonly strength: number;
  readonly comboMs: number;
  readonly onDone: (result: FightResult) => void;
}) {
  const [hp, setHp] = useState(fight.hp);
  const [combo, setCombo] = useState(0);
  const [end, setEnd] = useState<FightResult | null>(null);
  const start = useRef(performance.now());
  const lastClick = useRef(-Infinity);
  const recent = useRef<number[]>([]);
  const arena = useRef<HTMLDivElement>(null);
  const mounted = useRef(true);
  const { floaters, float } = useFloaters();
  const now = useFrameClock();
  const elapsed = Math.min(now - start.current, fight.durationMs);
  const endLeft = useRef(0);
  const timeLeft = end ? endLeft.current : fight.durationMs - elapsed;
  const shield = fight.shield && !end ? quickShield(elapsed) : 'down';

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (end) return;
    if (hp <= 0 || elapsed >= fight.durationMs) {
      const won = hp <= 0;
      const result = {
        won,
        stars: fightStars(won, fight.durationMs - elapsed, fight.durationMs),
        seconds: Math.round(elapsed / 1000),
      };
      endLeft.current = fight.durationMs - elapsed;
      setEnd(result);
      window.setTimeout(() => {
        if (mounted.current) onDone(result);
      }, SHOW_END_MS);
    }
  });

  const hit = (event: PointerEvent) => {
    event.preventDefault();
    if (end) return;
    const [x, y] = where(event, arena.current);
    if (shield === 'up') {
      setCombo(0);
      float(pl.lab.fight.reflected, x, y, 'miss');
      return;
    }
    const at = performance.now();
    if (!countsClick(recent.current, at)) return;
    recent.current = [...recent.current.filter((time) => at - time < 1000), at];
    const combined = nextCombo(combo, at - lastClick.current, comboMs);
    lastClick.current = at;
    setCombo(combined);
    const damage = clickDamage(strength, combined);
    setHp((before) => before - damage);
    float(`−${damage}`, x, y);
  };

  return (
    <div className={styles.game}>
      <Meters hp={hp} maxHp={fight.hp} timeLeftMs={timeLeft} durationMs={fight.durationMs} />
      <div className={styles.arena} ref={arena}>
        <button
          type="button"
          className={cx(
            styles.foe,
            shield === 'up' && styles.foeShield,
            shield === 'soon' && styles.foeWarning,
            end?.won && styles.foeBeaten,
          )}
          aria-label={pl.lab.fight.hit(name)}
          onPointerDown={hit}
        >
          <span aria-hidden="true">{shield === 'up' ? '🛡️' : end?.won ? '💫' : emoji}</span>
        </button>
        <Floaters floaters={floaters} now={now} />
      </div>
      <p
        className={cx(
          styles.flashLine,
          end?.won && styles.flashGood,
          end && !end.won && styles.flashBad,
        )}
        role="status"
      >
        {end
          ? end.won
            ? pl.lab.fight.won
            : pl.lab.fight.lost
          : shield === 'up'
            ? pl.lab.fight.shield
            : shield === 'soon'
              ? pl.lab.fight.shieldSoon
              : ''}
      </p>
      <p className={styles.gameStatus}>
        <span>
          {pl.lab.fight.combo(combo, comboMultiplier(combo).toFixed(2).replace('.', ','))}
        </span>
      </p>
    </div>
  );
}

const GUARDIAN_EMOJI: Readonly<Record<KeyRarity, string>> = {
  common: '🦠',
  rare: '🗿',
  epic: '👻',
  legendary: '🐲',
};

/**
 * The guardian at the end of an expedition: a clicker with one more mechanic for every rarer key
 * — weak points, circles to hit as their rings close, three phases with a shield and a finishing
 * blow — and, from the rare key on, the pet's ability every twelve seconds.
 */
export function GuardianFight({
  seed,
  keyRarity,
  strength,
  agility,
  comboMs,
  onDone,
}: {
  readonly seed: number;
  readonly keyRarity: KeyRarity;
  readonly strength: number;
  readonly agility: number;
  readonly comboMs: number;
  readonly onDone: (result: FightResult) => void;
}) {
  const plan = useMemo(() => guardianPlan(keyRarity), [keyRarity]);
  const windows = useMemo(() => timingWindows(agility), [agility]);
  const random = useRef(fightRandom(seed));
  const [startAt, setStartAt] = useState<number | null>(null);
  const [hp, setHp] = useState(plan.hp);
  const [combo, setCombo] = useState(0);
  const [weak, setWeak] = useState<{
    readonly x: number;
    readonly y: number;
    readonly until: number;
  } | null>(null);
  const [wave, setWave] = useState<readonly Circle[]>([]);
  const [judged, setJudged] = useState<Readonly<Record<string, Judgement>>>({});
  const [abilityReadyAt, setAbilityReadyAt] = useState(0);
  const [end, setEnd] = useState<FightResult | null>(null);
  const lastClick = useRef(-Infinity);
  const recent = useRef<number[]>([]);
  const nextWeakAt = useRef(0);
  const nextWaveAt = useRef(0);
  const nextShieldAt = useRef(0);
  const shieldFrom = useRef(-Infinity);
  const arena = useRef<HTMLDivElement>(null);
  const mounted = useRef(true);
  const { floaters, float } = useFloaters();

  const running = startAt !== null && end === null;
  const now = useFrameClock(startAt !== null);
  const elapsed = startAt === null ? 0 : now - startAt;
  const endLeft = useRef(0);
  const timeLeft = end ? endLeft.current : Math.max(0, plan.durationMs - elapsed);
  const mechanics = activeMechanics(plan, hp);
  const finisher = running && finishing(plan, hp);
  const attacking = wave.some((circle) => !(String(circle.id) in judged));
  const shieldTime = now - shieldFrom.current;
  const shieldSoon =
    running && mechanics.shield && shieldTime >= 0 && shieldTime < SHIELD_WARNING_MS;
  const shieldUp =
    running &&
    mechanics.shield &&
    shieldTime >= SHIELD_WARNING_MS &&
    shieldTime < SHIELD_WARNING_MS + SHIELD_UP_MS;
  const counter =
    running &&
    mechanics.shield &&
    shieldTime >= SHIELD_WARNING_MS + SHIELD_UP_MS &&
    shieldTime < SHIELD_WARNING_MS + SHIELD_UP_MS + COUNTER_MS;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // what happens on its own: the end, weak points, attacks with circles, the shield
  useEffect(() => {
    if (!running) return;
    if (hp <= 0 || timeLeft <= 0) {
      const won = hp <= 0;
      const result = {
        won,
        stars: fightStars(won, plan.durationMs - elapsed, plan.durationMs),
        seconds: Math.round(Math.min(elapsed, plan.durationMs) / 1000),
      };
      endLeft.current = timeLeft;
      setEnd(result);
      setWeak(null);
      setWave([]);
      window.setTimeout(() => {
        if (mounted.current) onDone(result);
      }, SHOW_END_MS);
      return;
    }
    const roll = random.current;
    if (mechanics.weakPoints && !attacking && !finisher) {
      if (weak && now > weak.until) {
        setWeak(null);
        nextWeakAt.current = now + 2000 + roll() * 2000;
      } else if (!weak && now >= nextWeakAt.current) {
        setWeak({ ...weakPointAt(roll), until: now + windows.weakPointMs });
      }
    } else if (weak) {
      setWeak(null);
    }
    if (mechanics.circles && !finisher) {
      if (wave.length === 0 && now >= nextWaveAt.current) {
        setJudged({});
        setWave(circleWave(roll, now + windows.approachMs, 3 + Math.floor(roll() * 3), 480));
      } else if (wave.length > 0) {
        const late = wave.filter(
          (circle) => !(String(circle.id) in judged) && now > circle.at + windows.goodMs,
        );
        if (late.length > 0) {
          setJudged((before) => ({
            ...before,
            ...Object.fromEntries(late.map((circle) => [String(circle.id), 'miss'])),
          }));
          setCombo(0);
          late.forEach((circle) => float(pl.lab.fight.judgements.miss, circle.x, circle.y, 'miss'));
        } else if (wave.every((circle) => String(circle.id) in judged)) {
          setWave([]);
          nextWaveAt.current = now + 4500 + roll() * 2000;
        }
      }
    } else if (wave.length > 0) {
      setWave([]);
    }
    if (mechanics.shield && !attacking && now >= nextShieldAt.current) {
      shieldFrom.current = now;
      nextShieldAt.current =
        now + SHIELD_WARNING_MS + SHIELD_UP_MS + COUNTER_MS + 3000 + roll() * 2500;
    }
  });

  const begin = () => {
    const at = performance.now();
    setStartAt(at);
    nextWeakAt.current = at + 1500;
    nextWaveAt.current = at + 3000;
    nextShieldAt.current = at + 2500;
  };

  const hitBody = (event: PointerEvent) => {
    event.preventDefault();
    if (!running) return;
    const [x, y] = where(event, arena.current);
    if (shieldUp) {
      setCombo(0);
      float(pl.lab.fight.reflected, x, y, 'miss');
      return;
    }
    if (attacking) {
      float(pl.lab.fight.guard, x, y, 'miss');
      return;
    }
    const at = performance.now();
    if (!countsClick(recent.current, at)) return;
    recent.current = [...recent.current.filter((time) => at - time < 1000), at];
    const combined = nextCombo(combo, at - lastClick.current, comboMs);
    lastClick.current = at;
    setCombo(combined);
    const times = (counter ? 2 : 1) * (finisher ? 2 : 1);
    const damage = clickDamage(strength, combined, times);
    setHp((before) => before - damage);
    float(`−${damage}`, x, y, times > 1 ? 'big' : 'hit');
  };

  const hitWeakPoint = (event: PointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!running || !weak) return;
    const damage = clickDamage(strength, combo, WEAK_POINT_HITS);
    setHp((before) => before - damage);
    float(`${pl.lab.fight.critical} −${damage}`, weak.x, weak.y, 'big');
    setWeak(null);
    nextWeakAt.current = performance.now() + 2500 + random.current() * 1500;
  };

  const hitCircle = (event: PointerEvent, circle: Circle) => {
    event.preventDefault();
    event.stopPropagation();
    if (!running || String(circle.id) in judged) return;
    const judgement = judge(performance.now() - circle.at, windows);
    setJudged((before) => ({ ...before, [String(circle.id)]: judgement }));
    if (judgement === 'miss') {
      setCombo(0);
      float(pl.lab.fight.judgements.miss, circle.x, circle.y, 'miss');
      return;
    }
    setCombo((before) => before + 1);
    const damage = Math.round(strength * JUDGED_HITS[judgement]);
    setHp((before) => before - damage);
    float(
      `${pl.lab.fight.judgements[judgement]} −${damage}`,
      circle.x,
      circle.y,
      judgement === 'perfect' ? 'big' : 'hit',
    );
  };

  const ability = () => {
    if (!running || performance.now() < abilityReadyAt) return;
    const damage = Math.round(strength * ABILITY_HITS);
    setHp((before) => before - damage);
    setAbilityReadyAt(performance.now() + ABILITY_COOLDOWN_MS);
    float(`🔥 −${damage}`, 0.5, 0.25, 'big');
  };

  const status = end
    ? end.won
      ? pl.lab.fight.won
      : pl.lab.fight.guardianLeft
    : shieldUp
      ? pl.lab.fight.shield
      : shieldSoon
        ? pl.lab.fight.shieldSoon
        : counter
          ? pl.lab.fight.counter
          : attacking
            ? pl.lab.fight.guard
            : finisher
              ? pl.lab.fight.finish
              : '';

  return (
    <div className={styles.game}>
      <p className={styles.guardianName}>
        {pl.lab.fight.guardians[keyRarity]}
        {plan.phased && startAt !== null && (
          <span className={styles.muted}> · {pl.lab.fight.phase(guardianPhase(plan, hp))}</span>
        )}
      </p>
      <Meters
        hp={hp}
        maxHp={plan.hp}
        timeLeftMs={startAt === null ? plan.durationMs : timeLeft}
        durationMs={plan.durationMs}
      />
      {startAt === null ? (
        <>
          <div className={styles.arena}>
            <span className={cx(styles.foe, styles.guardian, styles.foeWaiting)} aria-hidden="true">
              {GUARDIAN_EMOJI[keyRarity]}
            </span>
          </div>
          <button type="button" className={styles.bigButton} onClick={begin}>
            {pl.lab.fight.begin}
          </button>
        </>
      ) : (
        <div className={styles.arena} ref={arena}>
          <button
            type="button"
            className={cx(
              styles.foe,
              styles.guardian,
              shieldUp && styles.foeShield,
              shieldSoon && styles.foeWarning,
              counter && styles.foeCounter,
              end?.won && styles.foeBeaten,
            )}
            aria-label={pl.lab.fight.hit(pl.lab.fight.guardians[keyRarity])}
            onPointerDown={hitBody}
          >
            <span aria-hidden="true">
              {shieldUp ? '🛡️' : end?.won ? '💫' : GUARDIAN_EMOJI[keyRarity]}
            </span>
          </button>
          {weak && (
            <button
              type="button"
              className={styles.weakPoint}
              style={{ left: `${weak.x * 100}%`, top: `${weak.y * 100}%` }}
              aria-label={pl.lab.fight.weakPoint}
              onPointerDown={hitWeakPoint}
            />
          )}
          {wave.map((circle, i) =>
            String(circle.id) in judged || now < circle.at - windows.approachMs ? null : (
              <button
                key={circle.id}
                type="button"
                className={styles.circle}
                style={{ left: `${circle.x * 100}%`, top: `${circle.y * 100}%` }}
                aria-label={pl.lab.fight.circle}
                onPointerDown={(event) => hitCircle(event, circle)}
              >
                <span
                  className={styles.ring}
                  style={{
                    transform: `scale(${1 + 1.6 * Math.max(0, (circle.at - now) / windows.approachMs)})`,
                  }}
                />
                <span aria-hidden="true">{i + 1}</span>
              </button>
            ),
          )}
          {finisher && (
            <button type="button" className={styles.finisher} onPointerDown={hitBody}>
              {pl.lab.fight.finish}
            </button>
          )}
          <Floaters floaters={floaters} now={now} />
        </div>
      )}
      <p
        className={cx(
          styles.flashLine,
          end?.won && styles.flashGood,
          end && !end.won && styles.flashBad,
        )}
        role="status"
      >
        {status}
      </p>
      {startAt !== null && (
        <div className={styles.fightBar}>
          <span>
            {pl.lab.fight.combo(combo, comboMultiplier(combo).toFixed(2).replace('.', ','))}
          </span>
          {keyRarity !== 'common' && (
            <button type="button" disabled={!running || now < abilityReadyAt} onClick={ability}>
              {pl.lab.fight.ability}
              {now < abilityReadyAt ? ` · ${Math.ceil((abilityReadyAt - now) / 1000)} s` : ''}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
