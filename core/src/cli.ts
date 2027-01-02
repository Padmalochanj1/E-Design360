import { readFileSync, writeFileSync } from 'node:fs';
import { migrate } from './model.js';
const [source, target] = process.argv.slice(2);
if (!source || !target || source === target) {
  console.error('Usage: npm run convert -- old.json new.json (use two different files)');
  process.exit(1);
}
const { project, issues } = migrate(JSON.parse(readFileSync(source, 'utf8')));
writeFileSync(target, JSON.stringify(project, null, 2), { flag: 'wx' });
issues.forEach(i => console.log(i));
console.log(`Converted ${source} to ${target}. ${issues.length} item(s) to review.`);
