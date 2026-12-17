import { spawnSync } from 'node:child_process'
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const experimentsDir = dirname(fileURLToPath(import.meta.url))
const projectDir = dirname(experimentsDir)
const outDir = join(experimentsDir, 'out')
const storeFile = 'laptop-build/laptop-build.store.ts'
const pageFile = 'build-page/build-page.ts'
const secondChange = 'LaptopBuildStore > when a second change arrives during a check'

const cases = [
  {
    name: 'no-restore',
    file: storeFile,
    edits: [['                  selectedParts: store.acceptedParts() ?? [],\n', '']],
    failing: [
      'LaptopBuildStore > returns to the last accepted parts after a rejection',
      'LaptopBuildStore > returns to an empty list when the first part is rejected',
      'LaptopBuildStore > puts a removed part back after a rejection',
      'LaptopBuildStore > takes the same path with a general message for status 500',
      'LaptopBuildStore > takes the same path with a general message for status 0',
      'LaptopBuildStore > takes the same path when a rejection has no message',
      'LaptopBuildStore > still checks the next part after a rejection',
      `${secondChange} > loses both changes when the second check is rejected`,
      'buildPrice > reads selectedParts: price requests on a change 1, on its rejection 1',
      'BuildPage > unticks the rejected part, closes the dialog and enables Save',
    ],
  },
  {
    name: 'finalize',
    file: storeFile,
    edits: [
      ['{ acceptedParts: parts, isChecking: false }', '{ acceptedParts: parts }'],
      ['                  isChecking: false,\n', ''],
      [
        'tapResponse({\n',
        'tapResponse({\n              finalize: () => patchState(store, { isChecking: false }),\n',
      ],
    ],
    failing: [`${secondChange} > stays in the checking state until the second check answers`],
  },
  {
    name: 'exhaust-map',
    file: storeFile,
    edits: [
      ['pipe, switchMap, tap', 'exhaustMap, pipe, tap'],
      ['switchMap(() =>', 'exhaustMap(() =>'],
    ],
    failing: [
      `${secondChange} > stays in the checking state until the second check answers`,
      `${secondChange} > loses both changes when the second check is rejected`,
    ],
  },
  {
    name: 'server-message-for-every-status',
    file: storeFile,
    edits: [['(error.status === 422 && error.error?.message)', 'error.error?.message']],
    failing: [
      'LaptopBuildStore > takes the same path with a general message for status 500',
      'LaptopBuildStore > takes the same path with a general message for status 0',
    ],
  },
  {
    name: 'no-count',
    file: storeFile,
    edits: [['store.failedChecks() + 1', '1']],
    failing: [
      'LaptopBuildStore > counts a second rejection that a reader of the message cannot see',
      'BuildPage > shows a message for each rejection with the same text',
    ],
  },
  {
    name: 'effect-reads-message',
    file: pageFile,
    edits: [['if (this.store.failedChecks())', 'if (this.store.failureMessage())']],
    failing: ['BuildPage > shows a message for each rejection with the same text'],
  },
  {
    name: 'dialog-not-modal',
    file: 'build-page/checking-dialog.ts',
    edits: [
      ['dialog.showModal()', 'dialog.open = true'],
      ['dialog.close()', 'dialog.open = false'],
    ],
    failing: ['BuildPage > opens the dialog and disables Save while a check runs'],
  },
  {
    name: 'price-reads-selected',
    file: pageFile,
    edits: [['buildPrice(this.store.acceptedParts)', 'buildPrice(this.store.selectedParts)']],
    failing: ['BuildPage > sends no price request for a rejected change'],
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
      ...['pnpm', 'exec', 'ng', 'test', 'server-validation', '--watch=false'],
      ...[
        '--reporters=verbose',
        '--ts-config',
        '08-server-has-final-say/experiments/tsconfig.spec.json',
      ],
      ...['--include', `../experiments/out/${name}/**/*.spec.ts`],
    ],
    { cwd: dirname(projectDir), encoding: 'utf8' },
  )
  const output = `${result.stdout}${result.stderr}`.replace(/\x1b\[[0-9;]*m/g, '')
  const failed = [...output.matchAll(/^\s*×\s+\|?server-validation\|?\s+\S+ > (.+?)(?: \d+ms)?$/gm)]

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
