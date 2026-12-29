import {
	getNormalizedNumber,
	getNormalizedRomanNumber,
	prependWithZeros,
	romanToIntStr,
	NumberRegexStr,
	CompoundNumberDotRegexStr,
	CompoundNumberDashRegexStr,
	RomanNumberRegexStr,
	CompoundRomanNumberDotRegexStr,
	CompoundRomanNumberDashRegexStr,
	WordInASCIIRegexStr,
	WordInAnyLanguageRegexStr,
	getNormalizedDate_dd_Mmm_yyyy_NormalizerFn,
	getNormalizedDate_yyyy_Www_NormalizerFn,
	getNormalizedDate_yyyy_Www_mm_dd_NormalizerFn,
	getNormalizedDate_yyyy_dd_mm_NormalizerFn,
	getNormalizedDate_yyyy_mm_dd_NormalizerFn,
	getDateFormatSpec,
	getAllDateFormats,
	DateFormatUsage,
	Date_yyyy_mm_dd_RegexStr,
	Date_yyyy_dd_mm_RegexStr,
	Date_mm_dd_yyyy_RegexStr,
	Date_dd_mm_yyyy_RegexStr,
	Date_dd_Mmm_yyyy_RegexStr,
	Date_Mmm_dd_yyyy_RegexStr
} from "../../custom-sort/matchers";

describe('Plain numbers regexp', () => {
	let regexp: RegExp;
	beforeEach(() => {
		regexp = new RegExp('^' + NumberRegexStr, 'i');
	});
	it.each([
		['', null],
		[' ', null],
		[' 1', '1'], // leading spaces are swallowed
		['-1', null],
		['1', '1'],
		['1a', '1'],
		['3580', '3580'],
		['9', '9'],
		['7328964783268794325496783', '7328964783268794325496783']
	])('%s => %s', (s: string, out: string | null) => {
		const match: RegExpMatchArray | null = s.match(regexp)
		if (out) {
			expect(match).not.toBeNull()
			expect(match?.[1]).toBe(out)
		} else {
			expect(match).toBeNull()
		}
	})
})

describe('Plain compound numbers regexp (dot)', () => {
	let regexp: RegExp;
	beforeEach(() => {
		regexp = new RegExp('^' + CompoundNumberDotRegexStr, 'i');
	});
	it.each([
		['', null],
		[' ', null],
		[' 1', '1'], // leading spaces are swallowed
		['-1', null],
		['1', '1'],
		['1a', '1'],
		['3580', '3580'],
		['9', '9'],
		['7328964783268794325496783', '7328964783268794325496783'],
		['9.', '9'],
		['5.2', '5.2'],
		['5.-2', '5'],
		['12. 34', '12'],
		['.12  .34', null],
		['56.78.000.1', '56.78.000.1'],
		['56.78.000.1   ', '56.78.000.1'],
		['56.78.000.1abc', '56.78.000.1'],
		['56.78.-.1abc', '56.78'],
		['56.78-.1abc', '56.78'],
	])('%s => %s', (s: string, out: string | null) => {
		const match: RegExpMatchArray | null = s.match(regexp)
		if (out) {
			expect(match).not.toBeNull()
			expect(match?.[1]).toBe(out)
		} else {
			expect(match).toBeNull()
		}
	})
})

describe('Plain compound numbers regexp (dash)', () => {
	let regexp: RegExp;
	beforeEach(() => {
		regexp = new RegExp('^' + CompoundNumberDashRegexStr, 'i');
	});
	it.each([
		['', null],
		[' ', null],
		[' 1', '1'], // leading spaces are swallowed
		['.1', null],
		['1', '1'],
		['1a', '1'],
		['3580', '3580'],
		['9', '9'],
		['7328964783268794325496783', '7328964783268794325496783'],
		['9-', '9'],
		['5-2', '5-2'],
		['5-.2', '5'],
		['12- 34', '12'],
		['-12  -34', null],
		['56-78-000-1', '56-78-000-1'],
		['56-78-000-1   ', '56-78-000-1'],
		['56-78-000-1abc', '56-78-000-1'],
		['56-78-.-1abc', '56-78'],
		['56-78.-1abc', '56-78'],
	])('%s => %s', (s: string, out: string | null) => {
		const match: RegExpMatchArray | null = s.match(regexp)
		if (out) {
			expect(match).not.toBeNull()
			expect(match?.[1]).toBe(out)
		} else {
			expect(match).toBeNull()
		}
	})
})

describe('Plain Roman numbers regexp', () => {
	let regexp: RegExp;
	beforeEach(() => {
		regexp = new RegExp('^' + RomanNumberRegexStr, 'i');
	});
	it.each([
		['', null],
		[' ', null],
		[' i', 'i'], // leading spaces are swallowed
		['-i', null],
		['i', 'i'],
		['ia', 'i'],
		['mdclxv', 'mdclxv'],
		['iiiii', 'iiiii'],
		['viviviv794325496783', 'viviviv']
	])('%s => %s', (s: string, out: string | null) => {
		const match: RegExpMatchArray | null = s.match(regexp)
		if (out) {
			expect(match).not.toBeNull()
			expect(match?.[1]).toBe(out)
		} else {
			expect(match).toBeNull()
		}
	})
})

describe('Roman compound numbers regexp (dot)', () => {
	let regexp: RegExp;
	beforeEach(() => {
		regexp = new RegExp('^' + CompoundRomanNumberDotRegexStr, 'i');
	});
	it.each([
		['', null],
		[' ', null],
		[' I', 'I'], // leading spaces are swallowed
		['.I', null],
		['v', 'v'],
		['va', 'v'],
		['vava ', 'v'],
		['ix', 'ix'],
		['mclv96783', 'mclv'],
		['C.', 'C'],
		['v.ii', 'v.ii'],
		['xx.-x', 'xx'],
		['xx.x', 'xx.x'],
		['iv- v', 'iv'],
		['.12  .34', null],
		['vv.mc.lx.i', 'vv.mc.lx.i'],
		['mcm.m.mmm.l  ', 'mcm.m.mmm.l'],
		['iv.I.DDD.Iabc', 'iv.I.DDD.I'],
		['xiii.viii.-.1abc', 'xiii.viii'],
		['xvx.d-.iabc', 'xvx.d'],
		['xvx.d..iabc', 'xvx.d'],
	])('%s => %s', (s: string, out: string | null) => {
		const match: RegExpMatchArray | null = s.match(regexp)
		if (out) {
			expect(match).not.toBeNull()
			expect(match?.[1]).toBe(out)
		} else {
			expect(match).toBeNull()
		}
	})
})

describe('Roman compound numbers regexp (dash)', () => {
	let regexp: RegExp;
	beforeEach(() => {
		regexp = new RegExp('^' + CompoundRomanNumberDashRegexStr, 'i');
	});
	it.each([
		['', null],
		[' ', null],
		[' I', 'I'], // leading spaces are swallowed
		['.I', null],
		['v', 'v'],
		['va', 'v'],
		['vava ', 'v'],
		['ix', 'ix'],
		['mclv96783', 'mclv'],
		['C-', 'C'],
		['v-ii', 'v-ii'],
		['xx.-x', 'xx'],
		['xx.x', 'xx'],
		['iv- v', 'iv'],
		['-12  -34', null],
		['vv-mc-lx-i', 'vv-mc-lx-i'],
		['mcm-m-mmm-l  ', 'mcm-m-mmm-l'],
		['iv-I-DDD-Iabc', 'iv-I-DDD-I'],
		['xiii-viii-.-1abc', 'xiii-viii'],
		['xvx-d.-iabc', 'xvx-d'],
		['xvx-d--iabc', 'xvx-d']
	])('%s => %s', (s: string, out: string | null) => {
		const match: RegExpMatchArray | null = s.match(regexp)
		if (out) {
			expect(match).not.toBeNull()
			expect(match?.[1]).toBe(out)
		} else {
			expect(match).toBeNull()
		}
	})
})

describe('ASCII word regexp', () => {
	let regexp: RegExp;
	beforeEach(() => {
		regexp = new RegExp('^' + WordInASCIIRegexStr, 'i');
	});
	it.each([
		['', null],
		[' ', null],
		[' I', null], // leading spaces are not swallowed
		['I ', 'I'], // trailing spaces are swallowed
		['Abc', 'Abc'],
		['Sun', 'Sun'],
		['Hello123', 'Hello'],
		['John_', 'John'],
		['Title.', 'Title'],
		['Deutschstäder', 'Deutschst'],
		['ItalianoàèéìòùÈ', 'Italiano'],
		['PolskićśńĄł', 'Polski']
	])('%s => %s', (s: string, out: string | null) => {
		const match: RegExpMatchArray | null = s.match(regexp)
		if (out) {
			expect(match).not.toBeNull()
			expect(match?.[1]).toBe(out)
		} else {
			expect(match).toBeNull()
		}
	})
})

describe('Unicode word regexp', () => {
	let regexp: RegExp;
	beforeEach(() => {
		regexp = new RegExp('^' + WordInAnyLanguageRegexStr, 'ui');
	});
	it.each([
		['', null],
		[' ', null],
		[' I', null], // leading spaces are not swallowed
		['I ', 'I'], // trailing characters are ignored in unit test
		['Abc', 'Abc'],
		['Sun', 'Sun'],
		['Hello123', 'Hello'],
		['John_', 'John'],
		['Title.', 'Title'],
		['Deutschstäder_', 'Deutschstäder'],
		['ItalianoàèéìòùÈ', 'ItalianoàèéìòùÈ'],
		['PolskićśńĄł', 'PolskićśńĄł']
	])('%s => %s', (s: string, out: string | null) => {
		const match: RegExpMatchArray | null = s.match(regexp)
		if (out) {
			expect(match).not.toBeNull()
			expect(match?.[1]).toBe(out)
		} else {
			expect(match).toBeNull()
		}
	})
})

describe('prependWithZeros', () => {
	const Length = 5;
	it('should add leading zeros to empty string', () => {
		const s = prependWithZeros('', Length);
		expect(s).toBe('00000')
	})
	it('should add leading zeros to shorter string', () => {
		const s = prependWithZeros('12', Length);
		expect(s).toBe('00012')
	})
	it('should not add leading zeros to sufficient string', () => {
		const s = prependWithZeros('12345', Length);
		expect(s).toBe('12345')
	})
	it('should not add leading zeros to longer string', () => {
		const s = prependWithZeros('12345678', Length);
		expect(s).toBe('12345678')
	})
})

describe('getNormalizedNumber', () => {
	const LEN = 5;
	const params = [
		['', '00000000//', null],
		['1', '00000001//', undefined],
		['000', '00000000//', ' '],
		['000', '00000000//', ''],
		['1234567890123', '1234567890123//', ''],
		['1234567890123456789012345', '1234567890123456789012345//', ''], // No conversion to number should happen
		// Compound numbers - dot
		['1', '00000001//', '.'],
		['1 .1', '0000001 |00000001//', '.'],  // Invalid case, Regexp on matcher in the caller should guard against this
		['1. 1', '00000001|000000 1//', '.'],  // Invalid case, Regexp on matcher in the caller should guard against this
		['1..1', '00000001|00000001//', '.'],  // Edge case, consecutive separators treated as one
		['1.2', '00000001|00000002//', '.'],
		['1.2.', '00000001|00000002//', '.'],  // Edge case, trailing dangling separator is swallowed
		['1.2.3', '00000001|00000002|00000003//', '.'],
		['44.2314325423432.4', '00000044|2314325423432|00000004//', '.'],
		['0.0.0.0.', '00000000|00000000|00000000|00000000//', '.'], // Edge case, trailing dangling separator is swallowed
		['0.0.0.0', '00000000|00000000|00000000|00000000//', '.'],
		['0.0-0.0', '00000000|000000-0|00000000//', '.'], // Invalid case, Regexp on matcher in the caller should guard against this
		// Compound numbers - dash
		['1', '00000001//', '-'],
		['1 -1', '0000001 |00000001//', '-'],  // Invalid case, Regexp on matcher in the caller should guard against this
		['1- 1', '00000001|000000 1//', '-'],  // Invalid case, Regexp on matcher in the caller should guard against this
		['1--1', '00000001|00000001//', '-'],  // Edge case, consecutive separators treated as one
		['1-2', '00000001|00000002//', '-'],
		['1-2-', '00000001|00000002//', '-'],   // Edge case, trailing dangling separator is swallowed
		['1-2-3', '00000001|00000002|00000003//', '-'],
		['44-2314325423432-4', '00044|2314325423432|00004//', '-5'],
		['0-7-0-0-', '00000000|00000007|00000000|00000000//', '-'], // // Edge case, trailing dangling separator is swallowed
		['0-0.3-0', '00000|000.3|00000//', '-5'],
	];
	it.each(params)('>%s< should become %s (sep >%s<)', (s: string, out: string, separator?: string) => {
		if (separator === '-5') {
			expect(getNormalizedNumber(s, '-', LEN)).toBe(out)
		} else {
			expect(getNormalizedNumber(s, separator)).toBe(out)
		}
	})
})

describe('romanToIntStr', () => {
	const params = [
		['', '0'],
		['I', '1'],
		['II', '2'],
		['III', '3'],
		['IIII', '4'],
		['IIIII', '5'],
		['iv', '4'],
		['v', '5'],
		['vi', '6'],
		['vii', '7'],
		['viii', '8'],
		['iX', '9'],
		['x', '10'],
		['XI', '11'],
		['L', '50'],
		['C', '100'],
		['d', '500'],
		['M', '1000'],
		// formally correct, unused
		['iv', '4'],
		['iiv', '5'],
		['iiiv', '6'],
		['iiiiv', '7'],
		['iiiiiv', '8'],
		['12345', '0'],
	];
	it.each(params)('>%s< should be %s', (s: string, out: string) => {
		expect(romanToIntStr(s)).toBe(out)
	})
})

describe('getNormalizedRomanNumber', () => {
	const LEN = 5
	const params = [
		['', '00000//', null],
		['1', '00000//', undefined],
		['000', '00000//', ' '],
		['000', '00000//', ''],
		['1234567890123//', '00000//', ''],
		['00123', '00000//', ''],
		['1234567890123456789012345//', '00000//', ''], // No conversion to number should happen
		// Compound numbers - dot
		['i', '00001//', '.'],
		['ii .ii', '00002|00002//', '.'],  // Invalid case, Regexp on matcher in the caller should guard against this
		['iv. vi', '00004|00006//', '.'],  // Invalid case, Regexp on matcher in the caller should guard against this
		['X..C', '00010|00100//', '.'],  // Edge case, consecutive separators treated as one
		['C.M', '00100|01000//', '.'],
		['I.II.', '00001|00002//', '.'],  // Edge case, trailing dangling separator is swallowed
		['i.i.iv', '00001|00001|00004//', '.'],
		['MCMLXX.2314325423432.CM', '01970|00000|00900//', '.'],
		['0.0.0.0.', '00000|00000|00000|00000//', '.'], // Edge case, trailing dangling separator is swallowed
		['L.l.M.iiii', '00050|00050|01000|00004//', '.'],
		['v.v-v.v', '00005|00010|00005//', '.'], // Invalid case, Regexp on matcher in the caller should guard against this
		// Compound numbers - dash
		['i', '00001//', '-'],
		['ii -ii', '00002|00002//', '-'],  // Invalid case, Regexp on matcher in the caller should guard against this
		['iv- vi', '00004|00006//', '-'],  // Invalid case, Regexp on matcher in the caller should guard against this
		['X--C', '00010|00100//', '-'],  // Edge case, consecutive separators treated as one
		['C-M', '00100|01000//', '-'],
		['I-II-', '00001|00002//', '-'],  // Edge case, trailing dangling separator is swallowed
		['i-i-iv', '00001|00001|00004//', '-'],
		['MCMLXX-2314325423432-CM', '01970|00000|00900//', '-'],
		['0-0-0-0-', '00000|00000|00000|00000//', '-'], // Edge case, trailing dangling separator is swallowed
		['L-l-M-iiii', '00050|00050|01000|00004//', '-'],
		['v-v.v-v', '00005|00010|00005//', '-'], // Invalid case, Regexp on matcher in the caller should guard against this
	];
	it.each(params)('>%s< should become %s (sep >%s<)', (s: string, out: string, separator?: string) => {
		expect(getNormalizedRomanNumber(s, separator, LEN)).toBe(out)
	})
})

describe('getNormalizedDate_dd_Mmm_yyyy_NormalizerFn', () => {
	const params = [
		['13-Jan-2012', '2012-01-13//'],
		['3-Feb-2', '0002-02-03//'],
		['1-Mar-1900', '1900-03-01//'],
		['42-Apr-9999', '9999-04-42//'],
		['0-May-0', '0000-05-00//'],
		['21-Jun-2024', '2024-06-21//'],
		['7-Jul-1872', '1872-07-07//'],
		['15-Aug-1234', '1234-08-15//'],
		['1234-Sep-7777', '7777-09-1234//'],
		['3-Oct-2023', '2023-10-03//'],
		['8-Nov-2022', '2022-11-08//'],
		['18-Dec-2021', '2021-12-18//'],
		['88-Dec-2012', '2012-12-88//'], // Invalid case, Regexp on matcher in the caller should guard against this
		['13-JANUARY-2012', '2012-00-13//'], // Invalid case, Regexp on matcher in the caller should guard against this
		['1 .1', '0000-00-1 .1//'],  // Invalid case, Regexp on matcher in the caller should guard against this
		['', '0000-00-00//'],  // Invalid case, Regexp on matcher in the caller should guard against this
		['abc', '0000-00-abc//'],  // Invalid case, Regexp on matcher in the caller should guard against this
		['def-abc', '0000-00-def//'],  // Invalid case, Regexp on matcher in the caller should guard against this
	];
	it.each(params)('>%s< should become %s', (s: string, out: string) => {
		expect(getNormalizedDate_dd_Mmm_yyyy_NormalizerFn(s)).toBe(out)
	})
})

describe('getNormalizedDate_yyyy_dd_mm_NormalizerFn', () => {
	const params = [
		['2012-13-01', '2012-01-13//', '2012-13-01//'],
		['0001-03-02', '0001-02-03//', '0001-03-02//'],
		['7777-09-1234', '7777-1234-09//', '7777-09-1234//'],
	];
	it.each(params)('>%s< should become %s', (s: string, outForDDMM: string, outForMMDD: string) => {
		expect(getNormalizedDate_yyyy_dd_mm_NormalizerFn(s)).toBe(outForDDMM)
		expect(getNormalizedDate_yyyy_mm_dd_NormalizerFn(s)).toBe(outForMMDD)
	})
})

describe('getNormalizedDate_yyyy_Www_mm_dd_NormalizerFn', () => {
	const params = [
		['2012-W0 (01-13)', '2012-01-13//'],
		['0002-W12 (02-03)', '0002-02-03//'],
	];
	it.each(params)('>%s< should become %s', (s: string, out: string) => {
		expect(getNormalizedDate_yyyy_Www_mm_dd_NormalizerFn(s)).toBe(out)
	})
})

describe('getNormalizedDate_yyyy_Www_NormalizerFn', () => {
	/* ORDER for week numbers vs. dates of 1st day / last day of the week:
       W1  - exactly on the first day of 1st week - the actual title then decides about relative order
       W1- - before the first day of 1st week, yet after the last day of prev week)
       W1+ - after the last day of 1st week, yet before the first day of next week)
    */
	const params = [
		['2012-W1',  '2011-12-26//'],
		['2012-W1+', '2012-01-01>/'],
		['2012-W1-', '2011-12-26./'],
	];
	it.each(params)('>%s< should become %s', (s: string, out: string) => {
		expect(getNormalizedDate_yyyy_Www_NormalizerFn(s)).toBe(out)
	})
})

describe('getDateFormatSpec - historical date formats retain their regexps', () => {
	it.each([
		[Date_yyyy_mm_dd_RegexStr, ' *(\\d{4}-[0-3]*[0-9]-[0-3]*[0-9])'],
		[Date_yyyy_dd_mm_RegexStr, ' *(\\d{4}-[0-3]*[0-9]-[0-3]*[0-9])'],
		[Date_mm_dd_yyyy_RegexStr, ' *([0-3]*[0-9]-[0-3]*[0-9]-\\d{4})'],
		[Date_dd_mm_yyyy_RegexStr, ' *([0-3]*[0-9]-[0-3]*[0-9]-\\d{4})'],
		[Date_dd_Mmm_yyyy_RegexStr, ' *([0-3]*[0-9]-(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-\\d{4})'],
		[Date_Mmm_dd_yyyy_RegexStr, ' *((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-[0-3]*[0-9]-\\d{4})'],
	])('%s should be %s', (actual: string, expected: string) => {
		expect(actual).toBe(expected)
	})
	it('should return the same (cached) spec for the same format', () => {
		expect(getDateFormatSpec('yyyy-mm-dd', DateFormatUsage.TitlePattern)!.normalizerFn).toBe(getNormalizedDate_yyyy_mm_dd_NormalizerFn)
		expect(getDateFormatSpec('YYYY-MM-DD', DateFormatUsage.TitlePattern)!.normalizerFn).toBe(getNormalizedDate_yyyy_mm_dd_NormalizerFn)
		expect(getDateFormatSpec('dd-mmm-yyyy', DateFormatUsage.TitlePattern)!.normalizerFn).toBe(getNormalizedDate_dd_Mmm_yyyy_NormalizerFn)
	})
})

describe('getDateFormatSpec - format parsing', () => {
	it.each([
		['yyyy-mm-dd', 'yyyy-mm-dd', 'yyyy-mm-dd'],
		['dd.mm.yyyy', 'dd.mm.yyyy', 'dd.mm.yyyy'],
		['mm/dd/yy', 'mm/dd/yy', 'mm/dd/yy'],
		['yyyy_dd_mm', 'yyyy_dd_mm', 'yyyy_dd_mm'],
		['Mmm dd yyyy', 'Mmm dd yyyy', 'Mmm dd yyyy'],
		['yymmdd', 'yymmdd', 'yymmdd'],
		['yyyymmdd', 'yyyymmdd', 'yyyymmdd'],
		['ddMmmyy', 'ddMmmyy', 'ddMmmyy'],
		['ddmmmyyyy', 'ddMmmyyyy', undefined],     // in extractors the letter case matters
		['YYYY-MM-DD', 'yyyy-mm-dd', undefined],   // in extractors the letter case matters
		['DD-MMM-YYYY', 'dd-Mmm-yyyy', undefined], // in extractors the letter case matters
		// Invalid formats
		['', undefined, undefined],
		['dd-mm', undefined, undefined],
		['dd-mm-yyyy-', undefined, undefined],
		['-dd-mm-yyyy', undefined, undefined],
		['dd--mm-yyyy', undefined, undefined],
		['dd.mm-yyyy', undefined, undefined],  // mixed separators
		['dd.mmyyyy', undefined, undefined],   // partially separated
		['dd-dd-yyyy', undefined, undefined],
		['mm-yyyy-dd', undefined, undefined],  // the year must be first or last
		['yyyy-mm-dd-dd', undefined, undefined],
		['dd:mm:yyyy', undefined, undefined],  // unsupported separator
		['yyy-mm-dd', undefined, undefined],
		['dd-Mmmm-yyyy', undefined, undefined],
	])('>%s< should be >%s< in titles and >%s< in extractors', (format: string, inTitle?: string, inExtractor?: string) => {
		expect(getDateFormatSpec(format, DateFormatUsage.TitlePattern)?.canonicalFormat).toBe(inTitle)
		expect(getDateFormatSpec(format, DateFormatUsage.Extractor)?.canonicalFormat).toBe(inExtractor)
	})
	it('should accept all formats from getAllDateFormats()', () => {
		const formats = getAllDateFormats()
		expect(formats.length).toBe(96)
		formats.forEach((f) => {
			expect(getDateFormatSpec(f, DateFormatUsage.TitlePattern)?.canonicalFormat).toBe(f)
			expect(getDateFormatSpec(f, DateFormatUsage.Extractor)?.canonicalFormat).toBe(f)
		})
	})
})

describe('getDateFormatSpec - regexps', () => {
	it.each([
		['dd.mm.yyyy', DateFormatUsage.TitlePattern, ' *([0-3]*[0-9]\\.[0-3]*[0-9]\\.\\d{4})'],
		['dd.mm.yyyy', DateFormatUsage.Extractor, '(\\d{2}\\.\\d{2}\\.\\d{4})'],
		['dd/mm/yyyy', DateFormatUsage.Extractor, '(\\d{2}/\\d{2}/\\d{4})'],
		['yymmdd', DateFormatUsage.TitlePattern, ' *(\\d{2}\\d{2}\\d{2})'],
		['dd.mm.yy', DateFormatUsage.Extractor, '(?:^|[^\\d])(\\d{2}\\.\\d{2}\\.\\d{2})(?![\\d])'],
		['yymmdd', DateFormatUsage.Extractor, '(?:^|[^\\d])(\\d{2}\\d{2}\\d{2})(?![\\d])'],
		['Mmmddyy', DateFormatUsage.Extractor, '(?:^|[^A-Za-z])((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\\d{2}\\d{2})(?![\\d])'],
		['yyyyddMmm', DateFormatUsage.Extractor, '(?:^|[^\\d])(\\d{4}\\d{2}(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec))(?![A-Za-z])'],
	])('>%s< (usage %s) should become >%s<', (format: string, usage: DateFormatUsage, regexStr: string) => {
		expect(getDateFormatSpec(format, usage)?.regexStr).toBe(regexStr)
	})
})

describe('getDateFormatSpec - normalizers', () => {
	it.each([
		['dd.mm.yyyy', '15.03.2024', '2024-03-15//'],
		['dd.mm.yyyy', '5.3.2024', '2024-03-05//'],
		['mm/dd/yyyy', '03/15/2024', '2024-03-15//'],
		['yyyy_dd_mm', '2024_15_03', '2024-03-15//'],
		['Mmm dd yyyy', 'Mar 15 2024', '2024-03-15//'],
		['Mmm dd yyyy', 'mar 15 2024', '2024-03-15//'],  // month names are case-insensitive
		['dd-Mmm-yyyy', '15-MAR-2024', '2024-03-15//'],
		['yymmdd', '240315', '2024-03-15//'],
		['yymmdd', '000101', '2000-01-01//'],
		['yymmdd', '691231', '2069-12-31//'],
		['yymmdd', '700101', '1970-01-01//'],
		['yymmdd', '991231', '1999-12-31//'],
		['ddmmyy', '150324', '2024-03-15//'],
		['yyyymmdd', '20240315', '2024-03-15//'],
		['ddMmmyy', '15Mar24', '2024-03-15//'],
		['Mmmddyyyy', 'Mar152024', '2024-03-15//'],
		['dd/mm/yy', '1/2/05', '2005-02-01//'],
		['yy.mm.dd', '99.12.31', '1999-12-31//'],
	])('>%s< should normalize >%s< to >%s<', (format: string, s: string, out: string) => {
		expect(getDateFormatSpec(format, DateFormatUsage.TitlePattern)!.normalizerFn(s)).toBe(out)
	})
	it('should normalize yy and yyyy dates the same way', () => {
		const yy = getDateFormatSpec('dd.mm.yy', DateFormatUsage.Extractor)!.normalizerFn('15.03.24')
		const yyyy = getDateFormatSpec('yyyy-mm-dd', DateFormatUsage.TitlePattern)!.normalizerFn('2024-03-15')
		expect(yy).toBe(yyyy)
	})
})
