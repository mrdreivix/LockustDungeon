import type { ReactNode } from 'react';
import { pl, type RoomScreenCopy } from '../../i18n/pl';
import typography from '../../ui/typography.module.css';
import { useToast } from '../../ui/toast/toastContext';
import styles from './RoomPanel.module.css';

export type RoomWithScreen = keyof typeof pl.roomScreens;

interface RoomPanelProps {
  readonly room: RoomWithScreen;
  /** One line of real data about the room, e.g. how many sessions the Chronicle holds. */
  readonly info?: ReactNode;
  /** The room's working actions. Without them the panel lists the planned features as "soon". */
  readonly children?: ReactNode;
  /** Pufek's line and its lead, when something in the room says something else for now. */
  readonly heading?: string;
  readonly lead?: string;
}

/** Room name, Pufek's line and what the player can do in the room. */
export function RoomPanel({ room, info, children, heading, lead }: RoomPanelProps) {
  const { name } = pl.rooms[room];
  const copy: RoomScreenCopy = pl.roomScreens[room];

  return (
    <div className={styles.panel}>
      <div>
        <p className={typography.eyebrow}>
          {name} · {pl.houseName}
        </p>
        <h1 className={typography.heading}>{heading ?? copy.heading}</h1>
      </div>
      <p className={typography.lead}>{lead ?? copy.lead}</p>
      {info && <p className={styles.info}>{info}</p>}
      <div className={styles.actions}>
        {children ?? <PlannedFeatures features={copy.features ?? []} />}
      </div>
    </div>
  );
}

/** Buttons for features that are not built yet: they only say "soon". */
export function PlannedFeatures({ features }: { readonly features: readonly string[] }) {
  const showToast = useToast();
  return (
    <>
      {features.map((feature) => (
        <button
          key={feature}
          type="button"
          className={styles.feature}
          aria-disabled="true"
          onClick={() => showToast(pl.common.soonToast(feature))}
        >
          <span className={styles.featureName}>{feature}</span>
          <span className={styles.soon}>{pl.common.comingSoon}</span>
        </button>
      ))}
    </>
  );
}
