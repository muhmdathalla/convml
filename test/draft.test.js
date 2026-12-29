import test from 'node:test';
import assert from 'node:assert/strict';
import { listSupportedHeroes, analyzeDraftRuleBased as draft } from '../src/lib/ml-analyst.js';

test('S43 roster and lane coverage', () => {
  const heroes = listSupportedHeroes();
  assert.equal(new Set(heroes.map(h => h.name)).size, 134);
  for (const {name} of heroes) {
    for (const targetRole of ['Jungle','Roam','EXP','Mid','Gold']) {
      const result = draft({enemyHeroes:[name], targetRole});
      assert.ok(result.counterPicks.length, name + ' ' + targetRole);
      assert.ok(result.counterPicks.every(p => p.role === targetRole && p.name !== name && p.reason));
      assert.ok(result.priorityItems.length && result.enemies[0].tip);
    }
  }
});
test('draft constraints and tournament context', () => {
  const enemyHeroes = ['Fanny','Zhuxin','Dori'];
  const result = draft({enemyHeroes, allyHeroes:['Khufra'], bannedHeroes:['Kaja']});
  assert.ok(result.counterPicks.every(p => ![...enemyHeroes,'Khufra','Kaja'].includes(p.name)));
  assert.match(result.enemies[1].tip,/M7/);
  assert.match(result.enemies[0].tip,/S18/);
  assert.throws(() => draft({enemyHeroes, bannedHeroes:['fanny']}));
  assert.throws(() => draft({enemyHeroes:['constructor']}));
});
