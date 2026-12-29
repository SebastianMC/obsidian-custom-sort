import * as fs from 'fs'
import * as path from 'path'
import {ProblemCode, SortingSpecProcessor} from "../../custom-sort/sorting-spec-processor";

// Keeps the examples of the documentation files in sync with the parser:
//    each ```yaml block has to parse without errors,
//    each ```yaml invalid:<ProblemCodeName> block has to fail with that problem code

const REPO_ROOT: string = path.join(__dirname, '..', '..', '..')

// The minimum number of examples protects against a silently broken extraction
const DOCS: Array<[string, number]> = [
	['CREATE-SORTING-SPEC-WITH-AI.md', 40],
	['docs/syntax-reference.md', 6]
]

interface DocExample {
	lineNo: number           // line of the opening fence in the document
	expectedProblem?: string // ProblemCode name for the invalid examples
	specLines: Array<string> // the value of sorting-spec:, as YAML would give it
}

// The value of 'sorting-spec:' as YAML gives it: a block scalar (|) is dedented by the indentation of its first not empty line
const extractSortingSpec = (blockLines: Array<string>): Array<string>|undefined => {
	const keyIdx: number = blockLines.findIndex((l) => l.startsWith('sorting-spec:'))
	if (keyIdx < 0) return undefined
	const value: string = blockLines[keyIdx].substring('sorting-spec:'.length).trim()
	if (value !== '|') {
		return [value]
	}
	const valueLines: Array<string> = []
	for (const l of blockLines.slice(keyIdx + 1)) {
		if (l === '---' || (l.trim() !== '' && !l.startsWith(' '))) break
		valueLines.push(l)
	}
	const firstNotEmpty: string|undefined = valueLines.find((l) => l.trim() !== '')
	const indentation: number = firstNotEmpty ? firstNotEmpty.length - firstNotEmpty.trimStart().length : 0
	return valueLines.map((l) => l.substring(Math.min(indentation, l.length - l.trimStart().length)))
}

const extractExamples = (guide: string): Array<DocExample> => {
	const examples: Array<DocExample> = []
	const lines: Array<string> = guide.split('\n')
	let fence: {lineNo: number, info: string, lines: Array<string>}|undefined
	lines.forEach((line: string, idx: number) => {
		if (fence) {
			if (line.trim() === '```') {
				const [lang, ...attrs] = fence.info.split(/\s+/)
				if (lang === 'yaml') {
					const invalidAttr: string|undefined = attrs.find((a) => a.startsWith('invalid:'))
					examples.push({
						lineNo: fence.lineNo,
						expectedProblem: invalidAttr?.substring('invalid:'.length),
						specLines: extractSortingSpec(fence.lines) ?? []
					})
				}
				fence = undefined
			} else {
				fence.lines.push(line)
			}
		} else if (line.startsWith('```')) {
			fence = {lineNo: idx + 1, info: line.substring(3).trim(), lines: []}
		}
	})
	return examples
}

describe.each(DOCS)('Examples in %s', (docPath: string, minExpectedExamples: number) => {
	const examples: Array<DocExample> = extractExamples(fs.readFileSync(path.join(REPO_ROOT, docPath), 'utf-8'))

	it('should contain the expected number of examples', () => {
		expect(examples.length).toBeGreaterThanOrEqual(minExpectedExamples)
	})
	it.each(examples.map((e) => [e.lineNo, e]))('the example at line %i should contain sorting-spec:', (lineNo, e) => {
		expect((e as DocExample).specLines.length).toBeGreaterThan(0)
	})
	it.each(examples.filter((e) => !e.expectedProblem).map((e) => [e.lineNo, e]))('the valid example at line %i should parse', (lineNo, e) => {
		const processor = new SortingSpecProcessor(() => {})
		const result = processor.parseSortSpecFromText((e as DocExample).specLines, 'Some folder', 'sortspec.md')
		expect(processor.recentErrorMessage).toBeNull()
		expect(result).not.toBeNull()
	})
	const invalidExamples = examples.filter((e) => e.expectedProblem).map((e) => [e.lineNo, e])
	if (invalidExamples.length > 0) {
		it.each(invalidExamples)('the invalid example at line %i should fail with the expected problem', (lineNo, e) => {
			const example = e as DocExample
			const code: ProblemCode|undefined = ProblemCode[example.expectedProblem as keyof typeof ProblemCode]
			expect(code).toBeDefined()
			const processor = new SortingSpecProcessor(() => {})
			const result = processor.parseSortSpecFromText(example.specLines, 'Some folder', 'sortspec.md')
			expect(result).toBeNull()
			expect(processor.recentErrorMessage).toContain(`Problem: ${code}:${example.expectedProblem}`)
		})
	}
})
