import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addProject,
  addTopics,
  editProject,
  projectProgress,
  removeProject,
  removeTopic,
  renameTopic,
  restoreProject,
  restoreTopic,
  toggleTopic,
  type Project,
} from './projects';

function ids(): () => string {
  let next = 0;
  return () => `id${next++}`;
}

function biology(): readonly Project[] {
  return addProject(
    [],
    { name: ' Matura z  biologii ', color: 'green', deadline: '2027-05-05' },
    ['Komórka', '  ', 'Genetyka', 'Ewolucja'],
    ids(),
    1,
  )!.projects;
}

describe('study projects', () => {
  it('starts a project with its topics, skipping empty lines', () => {
    const [project] = biology();
    assert.equal(project?.name, 'Matura z biologii');
    assert.equal(project?.deadline, '2027-05-05');
    assert.deepEqual(project?.topics, [
      { id: 'id1', title: 'Komórka', done: false },
      { id: 'id2', title: 'Genetyka', done: false },
      { id: 'id3', title: 'Ewolucja', done: false },
    ]);
  });

  it('refuses a project without a name or with a day that does not exist', () => {
    assert.equal(addProject([], { name: ' ', color: 'gold', deadline: null }, [], ids(), 1), null);
    assert.equal(
      addProject([], { name: 'X', color: 'gold', deadline: '2027-02-30' }, [], ids(), 1),
      null,
    );
  });

  it('grows the progress as topics are learned', () => {
    let projects = biology();
    assert.deepEqual(projectProgress(projects[0]!), { done: 0, total: 3, ratio: 0 });
    projects = toggleTopic(projects, 'id0', 'id1');
    projects = toggleTopic(projects, 'id0', 'id3');
    assert.deepEqual(projectProgress(projects[0]!), { done: 2, total: 3, ratio: 2 / 3 });
    projects = toggleTopic(projects, 'id0', 'id3');
    assert.equal(projectProgress(projects[0]!).done, 1);
    assert.equal(toggleTopic(projects, 'id0', 'missing'), projects);
  });

  it('adds, renames, removes and restores topics', () => {
    const next = ids();
    for (let skip = 0; skip < 10; skip += 1) next();
    const added = addTopics(biology(), 'id0', ['Ekologia', ''], next);
    assert.ok(added);
    assert.deepEqual(added.topics, [{ id: 'id10', title: 'Ekologia', done: false }]);
    const renamed = renameTopic(added.projects, 'id0', 'id10', 'Ekologia i środowisko')!;
    assert.equal(renamed[0]?.topics.at(-1)?.title, 'Ekologia i środowisko');
    assert.equal(renameTopic(renamed, 'id0', 'id10', '  '), null);
    const removed = removeTopic(renamed, 'id0', 'id2');
    assert.ok(removed);
    assert.deepEqual(
      removed.projects[0]?.topics.map((topic) => topic.title),
      ['Komórka', 'Ewolucja', 'Ekologia i środowisko'],
    );
    assert.deepEqual(restoreTopic(removed.projects, removed.removed), renamed);
    assert.equal(addTopics(biology(), 'id0', ['  '], next), null);
  });

  it('edits a project and puts a removed one back', () => {
    const edited = editProject(biology(), 'id0', {
      name: 'Biologia',
      color: 'blue',
      deadline: null,
    })!;
    assert.equal(edited[0]?.name, 'Biologia');
    assert.equal(edited[0]?.topics.length, 3);
    const removed = removeProject(edited, 'id0');
    assert.ok(removed);
    assert.deepEqual(removed.projects, []);
    assert.deepEqual(restoreProject(removed.projects, removed.removed), edited);
  });
});
