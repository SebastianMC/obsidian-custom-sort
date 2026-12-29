import {
	getDateForWeekOfYear
} from "../utils/week-of-year";

export const RomanNumberRegexStr: string = ' *([MDCLXVI]+)'; // Roman number
export const CompoundRomanNumberDotRegexStr: string = ' *([MDCLXVI]+(?:\\.[MDCLXVI]+)*)';// Compound Roman number with dot as separator
export const CompoundRomanNumberDashRegexStr: string = ' *([MDCLXVI]+(?:-[MDCLXVI]+)*)'; // Compound Roman number with dash as separator

export const NumberRegexStr: string = ' *(\\d+)';  // Plain number
export const CompoundNumberDotRegexStr: string = ' *(\\d+(?:\\.\\d+)*)'; // Compound number with dot as separator
export const CompoundNumberDashRegexStr: string = ' *(\\d+(?:-\\d+)*)'; // Compound number with dash as separator

export const Date_yyyy_Www_mm_dd_RegexStr: string = ' *(\\d{4}-W[0-5]*[0-9] \\([0-3]*[0-9]-[0-3]*[0-9]\\))'
export const Date_yyyy_WwwISO_RegexStr: string = ' *(\\d{4}-W[0-5]*[0-9][-+]?)'
export const Date_yyyy_Www_RegexStr: string = Date_yyyy_WwwISO_RegexStr

export const DOT_SEPARATOR = '.' // ASCII 46
export const DASH_SEPARATOR = '-'

const SLASH_SEPARATOR = '/' // ASCII 47, right before ASCII 48 = '0'
const GT_SEPARATOR = '>' // ASCII 62, alphabetical sorting in Collator puts it after /
const PIPE_SEPARATOR = '|'  // ASCII 124

const EARLIER_THAN_SLASH_SEPARATOR = DOT_SEPARATOR
const LATER_THAN_SLASH_SEPARATOR = GT_SEPARATOR

export const DEFAULT_NORMALIZATION_PLACES = 8;  // Fixed width of a normalized number (with leading zeros)

// Property escapes:
// https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_Expressions/Unicode_Property_Escapes
// https://stackoverflow.com/a/48902765
//
// Using Unicode property escapes to express 'a letter in any modern language'
export const WordInAnyLanguageRegexStr = '(\\p{Letter}+)'   // remember about the /u option -> /\p{Letter}+/u

export const WordInASCIIRegexStr = '([a-zA-Z]+)'

export function prependWithZeros(s: string|undefined, minLength: number): string {
	if ('string' === typeof s) {
		if (s.length < minLength) {
			const delta: number = minLength - s.length;
			return '000000000000000000000000000'.substring(0, delta) + s;
		} else {
			return s;
		}
	} else {
		return prependWithZeros((s ?? '').toString(), minLength)
	}
}

// Accepts trimmed number (compound or not) as parameter. No internal verification!!!

export function getNormalizedNumber(s: string = '', separator?: string, places?: number): string | null {
	// The strange PIPE_SEPARATOR and trailing // are to allow correct sorting of compound numbers:
	// 1-1 should go before 1-1-1 and 1 should go yet earlier.
	// That's why the conversion to:
	// 1//
	// 1|1//
	// 1|1|1//
	// guarantees correct order (/ = ASCII 47, | = ASCII 124)
	if (separator) {
		const components: Array<string> = s.split(separator).filter(s => s)
		return `${components.map((c) => prependWithZeros(c, places ?? DEFAULT_NORMALIZATION_PLACES)).join(PIPE_SEPARATOR)}${SLASH_SEPARATOR}${SLASH_SEPARATOR}`
	} else {
		return `${prependWithZeros(s, places ?? DEFAULT_NORMALIZATION_PLACES)}${SLASH_SEPARATOR}${SLASH_SEPARATOR}`
	}
}

function RomanCharToInt(c: string): number {
	const Roman: string = '0iIvVxXlLcCdDmM';
	const RomanValues: Array<number> = [0, 1, 1, 5, 5, 10, 10, 50, 50, 100, 100, 500, 500, 1000, 1000];
	if (c) {
		const idx: number = Roman.indexOf(c[0])
		return idx > 0 ? RomanValues[idx] : 0;
	} else {
		return 0;
	}
}

export function romanToIntStr(rs: string): string {
	if (rs == null) return '0';

	let num = RomanCharToInt(rs.charAt(0));
	let prev, curr;

	for (let i = 1; i < rs.length; i++) {
		curr = RomanCharToInt(rs.charAt(i));
		prev = RomanCharToInt(rs.charAt(i - 1));
		if (curr <= prev) {
			num += curr;
		} else {
			num = num - prev * 2 + curr;
		}
	}

	return `${num}`;
}

export function getNormalizedRomanNumber(s: string, separator?: string, places?: number): string | null {
	// The strange PIPE_SEPARATOR and trailing // are to allow correct sorting of compound numbers:
	// 1-1 should go before 1-1-1 and 1 should go yet earlier.
	// That's why the conversion to:
	// 1//
	// 1|1//
	// 1|1|1//
	// guarantees correct order (/ = ASCII 47, | = ASCII 124)
	if (separator) {
		const components: Array<string> = s.split(separator).filter(s => s)
		return `${components.map((c) => prependWithZeros(romanToIntStr(c), places ?? DEFAULT_NORMALIZATION_PLACES)).join(PIPE_SEPARATOR)}${SLASH_SEPARATOR}${SLASH_SEPARATOR}`
	} else {
		return `${prependWithZeros(romanToIntStr(s), places ?? DEFAULT_NORMALIZATION_PLACES)}${SLASH_SEPARATOR}${SLASH_SEPARATOR}`
	}
}

export const DAY_POSITIONS = '00'.length
export const MONTH_POSITIONS = '00'.length
export const YEAR_POSITIONS = '0000'.length

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

const TWO_DIGITS_YEAR_PIVOT = 70 // yy: 00-69 => 20yy, 70-99 => 19yy (POSIX strptime convention)

// When separator is an empty string, componentsWidths (e.g. [2, 2, 2] for yymmdd) are used to cut the components
// twoDigitsYear: expand the yy component to yyyy, see TWO_DIGITS_YEAR_PIVOT
export function getNormalizedDate_NormalizerFn_for(separator: string, dayIdx: number, monthIdx: number, yearIdx: number, months?: string[], componentsWidths?: number[], twoDigitsYear?: boolean) {
	return (s: string): string | null => {
		// Assumption - the regex date matched against input s, no extensive defensive coding needed
		let components: string[]
		if (separator === '' && componentsWidths) {
			components = []
			let pos = 0
			for (const width of componentsWidths) {
				components.push(s.substring(pos, pos + width))
				pos += width
			}
		} else {
			components = s.split(separator)
		}
		const day = prependWithZeros(components[dayIdx], DAY_POSITIONS)
		const monthValue = months ? `${1 + MONTHS.findIndex((m) => m.toLowerCase() === components[monthIdx]?.toLowerCase())}` : components[monthIdx]
		const month = prependWithZeros(monthValue, MONTH_POSITIONS)
		let yearValue = components[yearIdx]
		if (twoDigitsYear) {
			const yy = Number.parseInt(yearValue, 10)
			yearValue = Number.isNaN(yy) ? yearValue : `${yy < TWO_DIGITS_YEAR_PIVOT ? 2000 + yy : 1900 + yy}`
		}
		const year = prependWithZeros(yearValue, YEAR_POSITIONS)
		return `${year}-${month}-${day}${SLASH_SEPARATOR}${SLASH_SEPARATOR}`
	}
}

// Generic date formats, e.g. yyyy-mm-dd, dd.mm.yyyy, Mmm dd yyyy, yymmdd, ddMmmyy
//   - year: yyyy or yy, month: mm or Mmm (month name), day: dd
//   - in titles the letter case doesn't matter (e.g. \\[YYYY-MM-DD]), in extractors it does
//   - the order: year first (y-m-d, y-d-m) or year last (d-m-y, m-d-y)
//   - the same separator between all components, one of DATE_FORMAT_SEPARATORS, or no separator at all
export enum DateFormatUsage {
	TitlePattern,  // sorting symbol in title, e.g. \[dd.mm.yyyy]
	Extractor      // metadata value extractor, e.g. date(dd.mm.yyyy)
}

export const DATE_FORMAT_SEPARATORS: string[] = ['-', '.', '_', ' ', '/']

export interface DateFormatSpec {
	canonicalFormat: string  // e.g. dd-Mmm-yyyy, regardless of the letter case in the source
	regexStr: string         // contains exactly one matching group, the date to be passed to normalizerFn
	normalizerFn: (s: string) => string | null
}

enum DateComponent { Year, Month, Day }

interface DateFormatToken {
	token: string  // canonical letter case
	component: DateComponent
	width: number  // fixed width when no separator
	monthName?: boolean
	twoDigitsYear?: boolean
}

// Order matters: longer tokens first
const DATE_FORMAT_TOKENS: DateFormatToken[] = [
	{token: 'yyyy', component: DateComponent.Year, width: 4},
	{token: 'yy', component: DateComponent.Year, width: 2, twoDigitsYear: true},
	{token: 'Mmm', component: DateComponent.Month, width: 3, monthName: true},
	{token: 'mm', component: DateComponent.Month, width: 2},
	{token: 'dd', component: DateComponent.Day, width: 2},
]

const ALLOWED_DATE_COMPONENTS_ORDERS: DateComponent[][] = [
	[DateComponent.Year, DateComponent.Month, DateComponent.Day],
	[DateComponent.Year, DateComponent.Day, DateComponent.Month],
	[DateComponent.Day, DateComponent.Month, DateComponent.Year],
	[DateComponent.Month, DateComponent.Day, DateComponent.Year],
]

const MONTH_NAMES_REGEX_STR = `(?:${MONTHS.join('|')})`

const escapeDateSeparator = (separator: string): string => separator === '.' ? '\\.' : separator

const dateFormatSpecsCache: Map<string, DateFormatSpec> = new Map()

// Returns undefined for an invalid date format
export function getDateFormatSpec(format: string, usage: DateFormatUsage): DateFormatSpec | undefined {
	const tokens: DateFormatToken[] = []
	const separators: string[] = []
	// Historically, date sorting symbols in titles are case-insensitive and extractors are case-sensitive
	const caseSensitive: boolean = usage === DateFormatUsage.Extractor
	let pos = 0
	while (pos < format.length) {
		const token = DATE_FORMAT_TOKENS.find((t) => {
			const candidate = format.substring(pos, pos + t.token.length)
			return caseSensitive ? candidate === t.token : candidate.toLowerCase() === t.token.toLowerCase()
		})
		if (token) {
			tokens.push(token)
			pos += token.token.length
		} else if (tokens.length > 0 && DATE_FORMAT_SEPARATORS.includes(format[pos]) && separators.length < tokens.length) {
			separators.push(format[pos])
			pos++
		} else {
			return undefined
		}
	}
	if (tokens.length !== 3) return undefined
	if (separators.length !== 0 && (separators.length !== 2 || separators[0] !== separators[1])) return undefined
	const order = tokens.map((t) => t.component)
	if (!ALLOWED_DATE_COMPONENTS_ORDERS.some((o) => o.every((c, idx) => c === order[idx]))) return undefined

	const separator: string = separators[0] ?? ''
	const canonicalFormat = tokens.map((t) => t.token).join(separator)
	const cacheKey = `${usage}:${canonicalFormat}`
	const cached = dateFormatSpecsCache.get(cacheKey)
	if (cached) return cached

	const noSeparator: boolean = separator === ''
	const tokenRegexStr = (t: DateFormatToken): string => {
		if (t.monthName) return MONTH_NAMES_REGEX_STR
		if (t.component === DateComponent.Year) return `\\d{${t.width}}`
		if (noSeparator || usage === DateFormatUsage.Extractor) return '\\d{2}'
		return '[0-3]*[0-9]' // Lenient, as historically in titles
	}
	const dateRegexStr = tokens.map(tokenRegexStr).join(escapeDateSeparator(separator))
	let regexStr: string
	if (usage === DateFormatUsage.TitlePattern) {
		regexStr = ` *(${dateRegexStr})`
	} else if (noSeparator || tokens.some((t) => t.twoDigitsYear)) {
		// Guard the boundaries to not match a part of longer sequence of digits or letters. No lookbehind (iOS)
		//    With yy e.g. the dd.mm.yy must not match the 15.03.20 in 15.03.2024
		//    The yyyy formats with a separator are intentionally not guarded, for backward compatibility
		const boundaryOf = (t: DateFormatToken) => t.monthName ? 'A-Za-z' : '\\d'
		regexStr = `(?:^|[^${boundaryOf(tokens[0])}])(${dateRegexStr})(?![${boundaryOf(tokens[2])}])`
	} else {
		regexStr = `(${dateRegexStr})`
	}
	const idxOf = (c: DateComponent) => order.indexOf(c)
	const spec: DateFormatSpec = {
		canonicalFormat: canonicalFormat,
		regexStr: regexStr,
		normalizerFn: getNormalizedDate_NormalizerFn_for(
			separator,
			idxOf(DateComponent.Day),
			idxOf(DateComponent.Month),
			idxOf(DateComponent.Year),
			tokens[idxOf(DateComponent.Month)].monthName ? MONTHS : undefined,
			noSeparator ? tokens.map((t) => t.width) : undefined,
			tokens[idxOf(DateComponent.Year)].twoDigitsYear
		)
	}
	dateFormatSpecsCache.set(cacheKey, spec)
	return spec
}

// All valid date formats in canonical letter case, longest first - to build the detection regex
export function getAllDateFormats(): string[] {
	const formats: string[] = []
	const tokensOf = (c: DateComponent) => DATE_FORMAT_TOKENS.filter((t) => t.component === c)
	for (const order of ALLOWED_DATE_COMPONENTS_ORDERS) {
		for (const t0 of tokensOf(order[0])) for (const t1 of tokensOf(order[1])) for (const t2 of tokensOf(order[2])) {
			for (const separator of ['', ...DATE_FORMAT_SEPARATORS]) {
				formats.push([t0.token, t1.token, t2.token].join(separator))
			}
		}
	}
	return formats.sort((a, b) => b.length - a.length)
}

// Historical date formats, retained for backward compatibility of exported names
export const Date_yyyy_mm_dd_RegexStr: string = getDateFormatSpec('yyyy-mm-dd', DateFormatUsage.TitlePattern)!.regexStr
export const Date_yyyy_dd_mm_RegexStr: string = getDateFormatSpec('yyyy-dd-mm', DateFormatUsage.TitlePattern)!.regexStr
export const Date_mm_dd_yyyy_RegexStr: string = getDateFormatSpec('mm-dd-yyyy', DateFormatUsage.TitlePattern)!.regexStr
export const Date_dd_mm_yyyy_RegexStr: string = getDateFormatSpec('dd-mm-yyyy', DateFormatUsage.TitlePattern)!.regexStr
export const Date_dd_Mmm_yyyy_RegexStr: string = getDateFormatSpec('dd-Mmm-yyyy', DateFormatUsage.TitlePattern)!.regexStr // Date like 01-Jan-2020
export const Date_Mmm_dd_yyyy_RegexStr: string = getDateFormatSpec('Mmm-dd-yyyy', DateFormatUsage.TitlePattern)!.regexStr // Date like Jan-01-2020

export const getNormalizedDate_yyyy_mm_dd_NormalizerFn = getDateFormatSpec('yyyy-mm-dd', DateFormatUsage.TitlePattern)!.normalizerFn
export const getNormalizedDate_yyyy_dd_mm_NormalizerFn = getDateFormatSpec('yyyy-dd-mm', DateFormatUsage.TitlePattern)!.normalizerFn
export const getNormalizedDate_mm_dd_yyyy_NormalizerFn = getDateFormatSpec('mm-dd-yyyy', DateFormatUsage.TitlePattern)!.normalizerFn
export const getNormalizedDate_dd_mm_yyyy_NormalizerFn = getDateFormatSpec('dd-mm-yyyy', DateFormatUsage.TitlePattern)!.normalizerFn
export const getNormalizedDate_dd_Mmm_yyyy_NormalizerFn = getDateFormatSpec('dd-Mmm-yyyy', DateFormatUsage.TitlePattern)!.normalizerFn
export const getNormalizedDate_Mmm_dd_yyyy_NormalizerFn = getDateFormatSpec('Mmm-dd-yyyy', DateFormatUsage.TitlePattern)!.normalizerFn

const DateExtractor_orderModifier_earlier_than = '-'
const DateExtractor_orderModifier_later_than = '+'

const DateExtractor_yyyy_Www_mm_dd_Regex = /(\d{4})-W(\d{1,2}) \((\d{2})-(\d{2})\)/
const DateExtractor_yyyy_Www_Regex = /(\d{4})-W(\d{1,2})([-+]?)/

// Matching groups
const YEAR_IDX = 1
const WEEK_IDX = 2
const MONTH_IDX = 3
const DAY_IDX = 4
const RELATIVE_ORDER_IDX = 3  // For the yyyy-Www only: yyyy-Www- or yyyy-Www+

const DECEMBER = 12
const JANUARY = 1

export function getNormalizedDate_NormalizerFn_yyyy_Www_mm_dd(consumeWeek: boolean, weeksISO?: boolean) {
	return (s: string): string | null => {
		// Assumption - the regex date matched against input s, no extensive defensive coding needed
		const matches = consumeWeek ? DateExtractor_yyyy_Www_Regex.exec(s) : DateExtractor_yyyy_Www_mm_dd_Regex.exec(s)
		const yearStr = matches![YEAR_IDX]
		let yearNumber = Number.parseInt(yearStr,10)
		let monthNumber: number
		let dayNumber: number
		let separator = SLASH_SEPARATOR // different values enforce relative > < order of same dates
		let useLastDayOfWeek: boolean = false
		if (consumeWeek) {
			const weekNumberStr = matches![WEEK_IDX]
			const weekNumber = Number.parseInt(weekNumberStr, 10)
			const orderModifier: string|undefined = matches![RELATIVE_ORDER_IDX]
			if (orderModifier === DateExtractor_orderModifier_earlier_than) {
				separator = EARLIER_THAN_SLASH_SEPARATOR
			} else if (orderModifier === DateExtractor_orderModifier_later_than) {
				separator = LATER_THAN_SLASH_SEPARATOR // Will also need to adjust the date to the last day of the week
				useLastDayOfWeek = true
			}
			const dateForWeek = getDateForWeekOfYear(yearNumber, weekNumber, weeksISO, useLastDayOfWeek)
			monthNumber = dateForWeek.getMonth()+1 // 1 - 12
			dayNumber = dateForWeek.getDate() // 1 - 31
			// Be careful with edge dates, which can belong to previous or next year
			if (weekNumber === 1) {
				if (monthNumber === DECEMBER) {
					yearNumber--
				}
			}
			if (weekNumber >= 50) {
				if (monthNumber === JANUARY) {
					yearNumber++
				}
			}
		} else { // ignore week
			monthNumber = Number.parseInt(matches![MONTH_IDX],10)
			dayNumber = Number.parseInt(matches![DAY_IDX], 10)
		}
		return `${prependWithZeros(`${yearNumber}`, YEAR_POSITIONS)}` +
			`-${prependWithZeros(`${monthNumber}`, MONTH_POSITIONS)}` +
			`-${prependWithZeros(`${dayNumber}`, DAY_POSITIONS)}` +
			`${separator}${SLASH_SEPARATOR}`
	}
}

export const getNormalizedDate_yyyy_Www_mm_dd_NormalizerFn = getNormalizedDate_NormalizerFn_yyyy_Www_mm_dd(false)
export const getNormalizedDate_yyyy_WwwISO_NormalizerFn = getNormalizedDate_NormalizerFn_yyyy_Www_mm_dd(true, true)
export const getNormalizedDate_yyyy_Www_NormalizerFn = getNormalizedDate_NormalizerFn_yyyy_Www_mm_dd(true, false)
