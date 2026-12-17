import { spawnSync } from 'node:child_process'
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const experimentsDir = dirname(fileURLToPath(import.meta.url))
const projectDir = dirname(experimentsDir)
const outDir = join(experimentsDir, 'out')
const storeFile = 'in-store/catalog.store.ts'
const page = 'CatalogPage with the rxResource store'

const cases = [
  {
    name: 'reload-in-place-of-count',
    file: storeFile,
    edits: [
      [
        `                patchState(store, {
                  _refreshCount: store._refreshCount() + 1,
                  hasRemoveError: false,
                }),`,
        `                void store._laptops.reload(),`,
      ],
    ],
    failing: [
      `${page} > loads again when a laptop is removed during a load`,
      `${page} > sends the second removal after the first one ends`,
    ],
  },
  {
    name: 'value-without-hasValue',
    file: storeFile,
    edits: [['_laptops.hasValue() ? _laptops.value() : undefined', '_laptops.value()']],
    failing: [
      `${page} > shows an error, then loads the next page`,
      `${page} > keeps the rows when the next page fails`,
      `${page} > shows no rows of the old brand while another brand loads and after it fails`,
    ],
  },
  {
    name: 'no-previous-rows',
    file: storeFile,
    edits: [['rows ?? (previous?.source.brand === brand ? previous.value : [])', 'rows ?? []']],
    failing: [
      `${page} > keeps the rows when the next page fails`,
      `${page} > keeps the rows while the next page loads`,
      `${page} > loads again when a laptop is removed during a load`,
    ],
  },
  {
    name: 'rows-of-any-brand',
    file: storeFile,
    edits: [['previous?.source.brand === brand ? previous.value : []', 'previous?.value ?? []']],
    failing: [
      `${page} > shows no rows of the old brand while another brand loads and after it fails`,
    ],
  },
  {
    name: 'rx-method-error-flag-stays',
    file: 'in-store/rx-method-catalog.store.ts',
    edits: [['{ isLoading: true, hasError: false }', '{ isLoading: true }']],
    failing: ['CatalogPage with the rxMethod store > shows an error, then loads the next page'],
  },
]

function replaceOnce(text, [from, to]) {
  if (text.split(from).length !== 2) {
    throw new Error(`Expected exactly one match for:\n${from}`)
  }

  return text.replace(from, () => to)
}

function runSpecs(name) {
  const result = spawnSync(
    'corepack',
    [
      ...['pnpm', 'exec', 'ng', 'test', 'resource-places', '--watch=false'],
      ...[
        '--reporters=verbose',
        '--ts-config',
        '20-where-to-create-a-resource/experiments/tsconfig.spec.json',
      ],
      ...['--include', `../experiments/out/${name}/**/*.spec.ts`],
    ],
    { cwd: dirname(projectDir), encoding: 'utf8' },
  )
  const output = `${result.stdout}${result.stderr}`.replace(/\x1b\[[0-9;]*m/g, '')
  const failed = [...output.matchAll(/^\s*×\s+\|?resource-places\|?\s+\S+ > (.+?)(?: \d+ms)?$/gm)]

  return {
    failed: failed.map((match) => match[1]),
    summary: output.match(/^\s*Tests\s+(.+)$/m)?.[1] ?? 'no test summary',
    hasOtherError: /Failed Suites|Unhandled|\[ERROR\]/.test(output),
  }
}

let mismatches = 0

try {
  for (const { name, file, edits, failing } of cases) {
    const caseDir = join(outDir, name)
    cpSync(join(projectDir, 'src/lib'), caseDir, { recursive: true })
    const brokenFile = join(caseDir, file)
    writeFileSync(brokenFile, edits.reduce(replaceOnce, readFileSync(brokenFile, 'utf8')))

    const { failed, summary, hasOtherError } = runSpecs(name)
    const isMatch = !hasOtherError && failed.toSorted().join('\n') === failing.toSorted().join('\n')

    if (!isMatch) {
      mismatches++
    }

    console.log(`${isMatch ? 'MATCH' : 'MISMATCH'}  ${name}  (${summary})`)
    failed.forEach((test) => console.log(`    failed: ${test}`))
  }
} finally {
  rmSync(outDir, { recursive: true, force: true })
}

console.log(`\n${cases.length - mismatches} of ${cases.length} cases match their expected result`)
process.exitCode = mismatches ? 1 : 0
