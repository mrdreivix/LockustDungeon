import { useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react';
import {
  PROJECT_COLORS,
  PROJECT_NAME_MAX_LENGTH,
  projectProgress,
  TOPIC_TITLE_MAX_LENGTH,
  type Project,
  type ProjectColor,
  type Topic,
} from '../../domain/projects';
import { splitLines } from '../../domain/text';
import type { DayKey } from '../../domain/time';
import { formatCalendarDate } from '../../i18n/format';
import { pl } from '../../i18n/pl';
import { useGameActions, useGameState } from '../../state/react/gameContext';
import { cx } from '../../ui/cx';
import { LineIcon } from '../../ui/icons/LineIcon';
import { Spread } from './BookSpread';
import {
  BookButton,
  Card,
  ChoiceGroup,
  Empty,
  Field,
  FormButtons,
  FullNote,
  IconButton,
  PageHeading,
  partStyles,
  ProgressBar,
  SectionTitle,
  useReveal,
  focusItem,
  useFocusOnAdd,
} from './BookParts';
import { PROJECT_FILL } from './bookColors';
import { useBook, useWideBook, type ChapterProps } from './bookContext';
import { Countdown } from './PlanBits';
import lists from './BookLists.module.css';
import chapter from './ChapterPages.module.css';
import styles from './ProgressPage.module.css';

/**
 * Study projects split into topics: the projects on the left page, the chosen one's topics on
 * the right — tick a topic off once it is learned, and the progress grows.
 */
export function ProgressPage({ request, pageNumber }: ChapterProps) {
  const wide = useWideBook();
  const projects = useGameState((state) => state.book.projects);
  const [openId, setOpenId] = useState<string | null>(() =>
    request?.kind === 'open' ? request.id : null,
  );
  const [adding, setAdding] = useState(() => request?.kind === 'add' || projects.length === 0);
  const nameRef = useRef<HTMLInputElement>(null);
  useFocusOnAdd(request, nameRef);
  useReveal(request?.kind === 'open' ? (request.show ?? null) : null, request?.nonce ?? 0);
  // with two pages open, the second one never stays blank: it shows the first project
  const current =
    projects.find((project) => project.id === openId) ?? (wide ? (projects[0] ?? null) : null);

  const list = (
    <>
      <PageHeading title={pl.book.progress.heading} sub={pl.book.progress.subheading} />
      {adding ? (
        <Card icon="pencil" title={pl.book.progress.form.heading}>
          <ProjectForm
            nameRef={nameRef}
            onDone={(id) => {
              if (id) setOpenId(id);
              if (projects.length > 0 || id) setAdding(false);
            }}
            canCancel={projects.length > 0}
          />
        </Card>
      ) : (
        <BookButton icon="plus" wide onClick={() => setAdding(true)}>
          {pl.book.progress.form.heading}
        </BookButton>
      )}
      <section className={chapter.section}>
        <SectionTitle count={projects.length}>{pl.book.progress.projects}</SectionTitle>
        {projects.length === 0 ? (
          <Empty>{pl.book.progress.empty}</Empty>
        ) : (
          <ul className={styles.projects}>
            {projects.map((project) => (
              <li key={project.id}>
                <ProjectLine
                  project={project}
                  selected={project.id === current?.id}
                  onOpen={() => setOpenId(project.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );

  let detail: ReactNode;
  if (current) {
    detail = (
      <ProjectDetail
        key={current.id}
        project={current}
        onBack={wide ? undefined : () => setOpenId(null)}
      />
    );
  } else {
    detail = (
      <div className={chapter.pickHint}>
        <LineIcon name="progress" size={40} />
        {pl.book.progress.pickProject}
      </div>
    );
  }

  return wide ? (
    <Spread pageNumber={pageNumber} left={list} right={detail} />
  ) : (
    <Spread pageNumber={pageNumber} left={current ? detail : list} right={null} />
  );
}

function ProjectLine({
  project,
  selected,
  onOpen,
}: {
  readonly project: Project;
  readonly selected: boolean;
  readonly onOpen: () => void;
}) {
  const { today } = useBook();
  const progress = projectProgress(project);
  return (
    <button
      type="button"
      data-book-item={project.id}
      className={cx(lists.lineButton, styles.line, selected && lists.lineOn)}
      aria-label={pl.book.progress.openProject(project.name)}
      aria-current={selected ? 'true' : undefined}
      onClick={onOpen}
    >
      <span className={lists.text}>
        <span className={styles.lineHead}>
          <span className={lists.title}>{project.name}</span>
          <span className={styles.percent}>
            {pl.book.progress.percent(progress.done, progress.total)}
          </span>
        </span>
        <ProgressBar
          value={progress.ratio}
          label={pl.book.progress.progressLabel(project.name)}
          color={PROJECT_FILL[project.color]}
        />
        <span className={chapter.rowLine}>
          <span className={lists.meta}>
            {pl.book.progress.topics(progress.done, progress.total)}
          </span>
          {project.deadline && <Countdown day={project.deadline} today={today} />}
        </span>
      </span>
    </button>
  );
}

function ProjectDetail({
  project,
  onBack,
}: {
  readonly project: Project;
  readonly onBack?: () => void;
}) {
  const { today, offerUndo } = useBook();
  const actions = useGameActions();
  const [editing, setEditing] = useState(false);
  const progress = projectProgress(project);

  return (
    <>
      {onBack && (
        <BookButton variant="ghost" small className={chapter.back} onClick={onBack}>
          <LineIcon name="chevron" size={16} className={chapter.backIcon} />
          {pl.book.progress.allProjects}
        </BookButton>
      )}
      {editing ? (
        <Card icon="pencil" title={pl.book.progress.form.editHeading}>
          <ProjectForm initial={project} onDone={() => setEditing(false)} canCancel />
        </Card>
      ) : (
        <div className={chapter.detailHead}>
          <h3 className={chapter.detailTitle}>{project.name}</h3>
          <IconButton
            icon="pencil"
            label={pl.book.progress.editProject}
            onClick={() => setEditing(true)}
          />
          <IconButton
            icon="trash"
            danger
            label={`${pl.book.progress.removeProject}: ${project.name}`}
            onClick={(fromKeyboard) => {
              const removed = actions.book.removeProject(project.id);
              if (removed) {
                onBack?.();
                offerUndo(
                  pl.book.removed(project.name),
                  () => actions.book.restoreProject(removed),
                  fromKeyboard,
                );
              }
            }}
          />
          {project.deadline && (
            <p className={chapter.detailMeta}>
              {pl.book.progress.deadline(
                formatCalendarDate(project.deadline, today),
                pl.book.countdown(project.deadline, today),
              )}
            </p>
          )}
        </div>
      )}

      <div className={styles.summary}>
        <ProgressRing value={progress.ratio} color={PROJECT_FILL[project.color]} />
        <div className={styles.summaryText}>
          <p className={styles.summaryCount}>
            {pl.book.progress.topics(progress.done, progress.total)}
          </p>
          {progress.total > 0 && progress.done === progress.total && (
            <p className={styles.complete}>{pl.book.progress.complete}</p>
          )}
        </div>
      </div>

      <section className={chapter.section}>
        <SectionTitle count={project.topics.length}>{pl.book.progress.topicsHeading}</SectionTitle>
        {project.topics.length === 0 ? (
          <Empty>{pl.book.progress.noTopics}</Empty>
        ) : (
          <TopicList project={project} />
        )}
        <AddTopic projectId={project.id} />
      </section>
    </>
  );
}

/** A ring of the project's colour, closing as the topics are learned. */
function ProgressRing({
  value,
  color,
}: {
  readonly value: number;
  readonly color: readonly [string, string];
}) {
  const radius = 30;
  const length = 2 * Math.PI * radius;
  return (
    <svg className={styles.ring} viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r={radius} fill="none" stroke="#efe2c6" strokeWidth="10" />
      <circle
        className={styles.ringFill}
        cx="40"
        cy="40"
        r={radius}
        fill="none"
        stroke={color[1]}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${length * value} ${length}`}
        transform="rotate(-90 40 40)"
      />
      <text x="40" y="45" textAnchor="middle" className={styles.ringText}>
        {Math.round(value * 100)}%
      </text>
    </svg>
  );
}

function TopicList({ project }: { readonly project: Project }) {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <ul className={lists.list}>
      {project.topics.map((topic) =>
        topic.id === editing ? (
          <li key={topic.id} className={chapter.editing}>
            <RenameTopic
              projectId={project.id}
              topic={topic}
              onDone={() => {
                setEditing(null);
                focusItem(topic.id);
              }}
            />
          </li>
        ) : (
          <TopicRow
            key={topic.id}
            projectId={project.id}
            topic={topic}
            onEdit={() => setEditing(topic.id)}
          />
        ),
      )}
    </ul>
  );
}

function TopicRow({
  projectId,
  topic,
  onEdit,
}: {
  readonly projectId: string;
  readonly topic: Topic;
  readonly onEdit: () => void;
}) {
  const { offerUndo } = useBook();
  const actions = useGameActions();
  return (
    <li data-book-item={topic.id} tabIndex={-1} className={lists.row}>
      <label className={cx(lists.label, topic.done && lists.done)}>
        <input
          type="checkbox"
          className={lists.check}
          checked={topic.done}
          onChange={() => actions.book.toggleTopic(projectId, topic.id)}
        />
        <span className={lists.text}>
          <span className={lists.title}>{topic.title}</span>
        </span>
        {topic.done && <span className={styles.learned}>{pl.book.progress.learned}</span>}
      </label>
      <span className={lists.actions}>
        <IconButton
          icon="pencil"
          label={pl.book.progress.renameTopic(topic.title)}
          onClick={onEdit}
        />
        <IconButton
          icon="trash"
          danger
          label={pl.book.remove(topic.title)}
          onClick={(fromKeyboard) => {
            const removed = actions.book.removeTopic(projectId, topic.id);
            if (removed) {
              offerUndo(
                pl.book.removed(topic.title),
                () => actions.book.restoreTopic(removed),
                fromKeyboard,
              );
            }
          }}
        />
      </span>
    </li>
  );
}

function RenameTopic({
  projectId,
  topic,
  onDone,
}: {
  readonly projectId: string;
  readonly topic: Topic;
  readonly onDone: () => void;
}) {
  const actions = useGameActions();
  const [title, setTitle] = useState(topic.title);
  return (
    <form
      className={chapter.inlineForm}
      onSubmit={(event) => {
        event.preventDefault();
        if (actions.book.renameTopic(projectId, topic.id, title)) onDone();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onDone();
        }
      }}
    >
      <input
        className={partStyles.input}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        aria-label={pl.book.progress.renameTopic(topic.title)}
        maxLength={TOPIC_TITLE_MAX_LENGTH}
        autoComplete="off"
        autoFocus
      />
      <IconButton icon="close" label={pl.book.cancel} onClick={onDone} />
      <BookButton type="submit" variant="gold" icon="check" disabled={title.trim() === ''}>
        {pl.book.save}
      </BookButton>
    </form>
  );
}

function AddTopic({ projectId }: { readonly projectId: string }) {
  const actions = useGameActions();
  const [title, setTitle] = useState('');
  const [full, setFull] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const add = (event: FormEvent) => {
    event.preventDefault();
    if (title.trim() === '') return;
    const added = actions.book.addTopics(projectId, [title]);
    setFull(added === null);
    if (!added) return;
    setTitle('');
    inputRef.current?.focus();
  };
  return (
    <form className={cx(chapter.form, styles.addTopic)} onSubmit={add}>
      <div className={chapter.inlineForm}>
        <input
          ref={inputRef}
          className={partStyles.input}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={pl.book.progress.addTopicPlaceholder}
          aria-label={pl.book.progress.addTopicLabel}
          maxLength={TOPIC_TITLE_MAX_LENGTH}
          autoComplete="off"
          enterKeyHint="done"
        />
        <BookButton type="submit" icon="plus" disabled={title.trim() === ''}>
          {pl.book.progress.addTopic}
        </BookButton>
      </div>
      <FullNote show={full} />
    </form>
  );
}

function ProjectForm({
  initial,
  onDone,
  canCancel,
  nameRef,
}: {
  readonly initial?: Project;
  /** With the id of a new project, or nothing (edited, or cancelled). */
  readonly onDone: (newId?: string) => void;
  readonly canCancel: boolean;
  readonly nameRef?: RefObject<HTMLInputElement | null>;
}) {
  const actions = useGameActions();
  const [name, setName] = useState(initial?.name ?? '');
  const [color, setColor] = useState<ProjectColor>(initial?.color ?? 'gold');
  const [deadline, setDeadline] = useState<DayKey | ''>(initial?.deadline ?? '');
  const [topics, setTopics] = useState('');
  const [full, setFull] = useState(false);
  const copy = pl.book.progress.form;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim() === '') return;
    const draft = { name, color, deadline: deadline === '' ? null : deadline };
    if (initial) {
      if (actions.book.editProject(initial.id, draft)) onDone();
      return;
    }
    const added = actions.book.addProject(draft, splitLines(topics, TOPIC_TITLE_MAX_LENGTH));
    setFull(added === null);
    if (!added) return;
    setName('');
    setTopics('');
    setDeadline('');
    onDone(added.id);
  };

  return (
    <form
      className={chapter.form}
      onSubmit={submit}
      onKeyDown={(event) => {
        if (canCancel && event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onDone();
        }
      }}
    >
      <Field label={copy.name}>
        {(id) => (
          <input
            ref={nameRef}
            id={id}
            className={partStyles.input}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={copy.placeholder}
            maxLength={PROJECT_NAME_MAX_LENGTH}
            autoComplete="off"
            autoFocus={initial !== undefined}
          />
        )}
      </Field>
      <ChoiceGroup
        label={copy.color}
        value={color}
        onChange={setColor}
        swatches
        choices={PROJECT_COLORS.map((option) => ({
          value: option,
          label: pl.book.progress.colors[option],
          icon: (
            <span
              className={styles.swatch}
              style={{
                background: `linear-gradient(180deg, ${PROJECT_FILL[option][0]}, ${PROJECT_FILL[option][1]})`,
              }}
            />
          ),
        }))}
      />
      <Field label={copy.deadline} optional>
        {(id) => (
          <input
            id={id}
            type="date"
            className={cx(partStyles.input, partStyles.dateInput)}
            value={deadline}
            onChange={(event) => setDeadline(event.target.value)}
          />
        )}
      </Field>
      {!initial && (
        <Field label={copy.topics} optional>
          {(id) => (
            <textarea
              id={id}
              className={partStyles.input}
              value={topics}
              onChange={(event) => setTopics(event.target.value)}
              placeholder={copy.topicsPlaceholder}
              rows={4}
            />
          )}
        </Field>
      )}
      <FormButtons
        submit={initial ? pl.book.save : copy.add}
        disabled={name.trim() === ''}
        onCancel={canCancel ? () => onDone() : undefined}
      />
      <FullNote show={full} />
    </form>
  );
}
