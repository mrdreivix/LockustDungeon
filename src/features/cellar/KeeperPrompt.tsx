import keeperUrl from '../../assets/guardians/keeper.webp';
import { keeperLevel } from '../../domain/expedition/golemFight';
import { pl } from '../../i18n/pl';
import { Button } from '../../ui/Button';
import { Plaque } from '../../ui/Plaque';
import { Sheet } from '../../ui/Sheet';
import styles from './KeeperPrompt.module.css';

interface KeeperPromptProps {
  readonly open: boolean;
  readonly onFight: () => void;
  readonly onClose: () => void;
}

/**
 * Tapping Klucznik in the cellar asks first: who he is, what his fight is like, and whether
 * Pufek wants to take him on now. Only "Walcz!" leads to the dungeon of his fight.
 */
export function KeeperPrompt({ open, onFight, onClose }: KeeperPromptProps) {
  const plan = keeperLevel();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={pl.keeper.name}
      description={pl.keeper.prompt.text}
      closeLabel={pl.common.close}
      look="framed"
      art={<img src={keeperUrl} alt="" width={1000} height={1218} />}
    >
      <Plaque
        title={pl.keeper.prompt.question}
        text={pl.keeper.prompt.about(plan.maxHp, Math.round(plan.durationMs / 1000))}
      />
      <div className={styles.buttons}>
        <Button variant="primary" size="large" block onClick={onFight}>
          {pl.keeper.prompt.fight}
        </Button>
        <Button size="large" block onClick={onClose}>
          {pl.keeper.prompt.later}
        </Button>
      </div>
    </Sheet>
  );
}
