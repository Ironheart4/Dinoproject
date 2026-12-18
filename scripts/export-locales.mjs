import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = fileURLToPath(new URL('../', import.meta.url))
const localeCodes = [
  'en',
  'zh-CN',
  'es',
  'hi',
  'ar',
  'fr',
  'pt',
  'bn',
  'ru',
  'ur',
  'id',
  'de',
  'ja',
  'ko',
  'sw',
  'af',
]

function propertyName(name) {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) {
    return name.text
  }
  throw new Error('Locale objects must use static property names.')
}

function literalValue(node) {
  if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) {
    return literalValue(node.expression)
  }
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text
  }
  if (ts.isObjectLiteralExpression(node)) {
    return Object.fromEntries(
      node.properties.map((property) => {
        if (!ts.isPropertyAssignment(property)) {
          throw new Error('Locale objects must contain static property assignments.')
        }
        return [
          propertyName(property.name),
          literalValue(property.initializer),
        ]
      }),
    )
  }
  throw new Error(`Unsupported locale expression: ${node.getText()}`)
}

const localeDirectory = join(root, 'frontend', 'src', 'locales')
const outputDirectory = join(root, 'frontend', 'public', 'locales')
await mkdir(outputDirectory, { recursive: true })

for (const code of localeCodes) {
  const source = await readFile(join(localeDirectory, `${code}.ts`), 'utf8')
  const sourceFile = ts.createSourceFile(`${code}.ts`, source, ts.ScriptTarget.Latest, true)
  const variableName = code === 'zh-CN' ? 'zhCN' : code
  const declaration = sourceFile.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => statement.declarationList.declarations)
    .find((item) => ts.isIdentifier(item.name) && item.name.text === variableName)

  if (!declaration?.initializer) {
    throw new Error(`Could not find the locale object in ${code}.ts`)
  }

  const locale = literalValue(declaration.initializer)
  await writeFile(
    join(outputDirectory, `${code}.json`),
    `${JSON.stringify(locale, null, 2)}\n`,
  )
}
