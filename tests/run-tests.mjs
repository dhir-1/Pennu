import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import ts from 'typescript';

const ROOT = process.cwd();
const OUT = join(ROOT, '.test-dist');
rmSync(OUT, { recursive: true, force: true });

const FILES = [
  'src/types/models.ts',
  'src/utils/currency.ts',
  'src/utils/dates.ts',
  'src/utils/calculations.ts',
  'src/theme/colors.ts',
  'src/theme/festivals.ts',
  'tests/core.test.ts',
];

for (const rel of FILES) {
  const src = readFileSync(join(ROOT, rel), 'utf8');
  const transpiled = ts.transpileModule(src, {
    fileName: rel,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
      strict: true,
    },
  });
  const outPath = join(OUT, rel.replace(/\.ts$/, '.js'));
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, transpiled.outputText, 'utf8');
}

const res = spawnSync(process.execPath, ['--test', join(OUT, 'tests/core.test.js')], {
  stdio: 'inherit',
});
rmSync(OUT, { recursive: true, force: true });
process.exit(res.status ?? 1);
