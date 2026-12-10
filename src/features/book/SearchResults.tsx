import { useMemo } from 'react';
import { searchBook, SEARCH_MIN_LENGTH, type SearchHit } from '../../domain/book';
import { foldForSearch } from '../../domain/text';
import { formatCalendarDate } from '../../i18n/format';
import { pl } from '../../i18n/pl';
import { useGameState } from '../../state/react/gameContext';
import { LineIcon } from '../../ui/icons/LineIcon';
import { PlanKindDoodle } from '../calendar/PlanKindDoodle';
import { Spread } from './BookSpread';
import { PageHeading, SectionTitle } from './BookParts';
import { NOTE_PAPER } from './bookColors';
import { useBook, type BookTab } from './bookContext';
import lists from './BookLists.module.css';
import chapter from './ChapterPages.module.css';
import styles from './SearchResults.module.css';

const LEFT_PAGES = ['tasks', 'dates', 'notes'] as const;
const RIGHT_PAGES = ['flashcards', 'progress'] as const;

/** What the search found, grouped by chapter; a hit opens its chapter and lights itself up. */
export function SearchResults({
  query,
  pageNumber,
}: {
  readonly query: string;
  readonly pageNumber: number;
}) {
  const planner = useGameState((state) => state.planner);
  const book = useGameState((state) => state.book);
  const hits = useMemo(() => searchBook(planner, book, query), [planner, book, query]);
  const tooShort = foldForSearch(query.trim()).length < SEARCH_MIN_LENGTH;
  const byPage = (page: BookTab) => hits.filter((hit) => hit.page === page);

  const group = (page: BookTab) => {
    const found = byPage(page);
    if (found.length === 0) return null;
    return (
      <section key={page} className={chapter.section}>
        <SectionTitle count={found.length}>{pl.book.tabs[page]}</SectionTitle>
        <ul className={lists.list}>
          {found.map((hit, index) => (
            <li key={index}>
              <Hit hit={hit} query={query.trim()} />
            </li>
          ))}
        </ul>
      </section>
    );
  };

  return (
    <Spread
      pageNumber={pageNumber}
      left={
        <>
          <PageHeading
            title={pl.book.search.heading}
            sub={
              tooShort ? pl.book.search.tooShort : pl.book.search.found(hits.length, query.trim())
            }
          />
          {LEFT_PAGES.map(group)}
          {!tooShort && hits.length === 0 && (
            <div className={chapter.pickHint}>
              <LineIcon name="search" size={44} />
            </div>
          )}
        </>
      }
      right={<>{RIGHT_PAGES.map(group)}</>}
    />
  );
}

function Hit({ hit, query }: { readonly hit: SearchHit; readonly query: string }) {
  const { today, go } = useBook();
  switch (hit.page) {
    case 'tasks':
    case 'dates':
      return (
        <button
          type="button"
          className={lists.lineButton}
          onClick={() => go(hit.page, { kind: 'show', id: hit.item.id })}
        >
          <PlanKindDoodle
            kind={hit.item.kind}
            done={hit.item.done}
            size={18}
            className={lists.doodle}
          />
          <span className={lists.text}>
            <span className={lists.title}>
              <Marked text={hit.item.title} query={query} />
            </span>
            <span className={lists.meta}>
              {pl.calendar.kinds[hit.item.kind]} · {formatCalendarDate(hit.item.day, today)}
            </span>
          </span>
        </button>
      );
    case 'notes':
      return (
        <button
          type="button"
          className={lists.lineButton}
          onClick={() => go('notes', { kind: 'show', id: hit.note.id })}
        >
          <span className={styles.paper} style={{ background: NOTE_PAPER[hit.note.color] }} />
          <span className={lists.text}>
            <span className={lists.title}>
              <Marked text={hit.note.text} query={query} />
            </span>
          </span>
        </button>
      );
    case 'flashcards':
      return (
        <button
          type="button"
          className={lists.lineButton}
          onClick={() => go('flashcards', { kind: 'open', id: hit.deck.id, show: hit.card?.id })}
        >
          <LineIcon name="cards" size={18} className={styles.icon} />
          <span className={lists.text}>
            <span className={lists.title}>
              <Marked
                text={hit.card ? `${hit.card.front} → ${hit.card.back}` : hit.deck.name}
                query={query}
              />
            </span>
            <span className={lists.meta}>
              {hit.card ? pl.book.search.inDeck(hit.deck.name) : pl.book.search.deck}
            </span>
          </span>
        </button>
      );
    case 'progress':
      return (
        <button
          type="button"
          className={lists.lineButton}
          onClick={() => go('progress', { kind: 'open', id: hit.project.id, show: hit.topic?.id })}
        >
          <LineIcon name="progress" size={18} className={styles.icon} />
          <span className={lists.text}>
            <span className={lists.title}>
              <Marked text={hit.topic ? hit.topic.title : hit.project.name} query={query} />
            </span>
            <span className={lists.meta}>
              {hit.topic ? pl.book.search.inProject(hit.project.name) : pl.book.search.project}
            </span>
          </span>
        </button>
      );
  }
}

/**
 * The text with the words that matched highlighted. Matching ignores case and Polish letters,
 * and folding keeps the length of most text, so the place found maps back onto the original.
 */
function Marked({ text, query }: { readonly text: string; readonly query: string }) {
  const folded = foldForSearch(text);
  const needle = foldForSearch(query);
  const at = needle === '' ? -1 : folded.indexOf(needle);
  if (at < 0 || folded.length !== text.length) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className={styles.mark}>{text.slice(at, at + needle.length)}</mark>
      {text.slice(at + needle.length)}
    </>
  );
}
