import {ValueConverters} from '../../custom-sort/value-converters'
import {
    tryParseAsMDataMatcherSpec,
    _unitTests
} from '../../custom-sort/mdata-matchers'

let valueConverters: ValueConverters

// Wrap the ValueConverters to check if they are called
function mockValueConverters() {
    if (!valueConverters) {
        valueConverters = new ValueConverters()
        valueConverters.toBooleanConverter = jest.fn(valueConverters.toBooleanConverter)
        valueConverters.specToBooleanConverter = jest.fn(valueConverters.specToBooleanConverter)
        valueConverters.toStringConverter = jest.fn(valueConverters.toStringConverter)
        valueConverters.specToStringConverter = jest.fn(valueConverters.specToStringConverter)
        valueConverters.toIntConverter = jest.fn(valueConverters.toIntConverter)
        valueConverters.specToIntConverter = jest.fn(valueConverters.specToIntConverter)
        valueConverters.toFloatConverter = jest.fn(valueConverters.toFloatConverter)
        valueConverters.specToFloatConverter = jest.fn(valueConverters.specToFloatConverter)

        // Populate initial module cache
        _unitTests.getMatchers(valueConverters)
    }
    jest.clearAllMocks()
}

/* Convenience syntax sugar */
const R /* Result type*/ = {
    MATCH: 'spec ok, match',
    NO_MATCH: 'spec ok, no-match',
    Err: {
        SPEC_SYNTAX: 'spec syntax error',
        SPEC_VALUE: 'spec value error',
    }
}

describe('MDataMatcher - exact value matchers', () => {
    it('value(...) should correctly parse plain value matcher and do the matching - plain syntax', () => {
        const matcher = tryParseAsMDataMatcherSpec('value(testValue)')
        expect(matcher!).toBeDefined()
        expect(matcher!.m('testValue')).toBe(true)
        expect(matcher!.m('otherValue')).toBe(false)
    })
    it('value(...) should correctly parse plain value matcher and do the matching - syntax with spaces', () => {
        // Leading and trailing spaces inside of value(...) are part of the value, the spaces after value(...) are ignored
        const result = tryParseAsMDataMatcherSpec('value(  test value   )   ')
        expect(result).toBeDefined()
        expect(result!.m('  test value   ')).toBe(true)
        expect(result!.m('test value')).toBe(false)
        expect(result!.m('other value')).toBe(false)
        expect(result!.m('')).toBe(false)
    })
    it('value(...) should reject the syntax with spaces and remainder', () => {
        const result = tryParseAsMDataMatcherSpec('value(  test Value   )   some remainder')
        expect(result).toBeUndefined()
    })
    it('value(...) should correctly parse plain value matcher and do the matching - numbers', () => {
        const matcher = tryParseAsMDataMatcherSpec('value(123.01)')
        expect(matcher!).toBeDefined()
        expect(matcher!.m('123.01')).toBe(true)
        expect(matcher!.m('123.1')).toBe(true)
        expect(matcher!.m('0123.01')).toBe(true)
        expect(matcher!.m('00123.000')).toBe(false)
        expect(matcher!.m('0000123.0001')).toBe(true)
    })
    it('valueE(...) should correctly parse plain value matcher and do the matching - numbers and true alphabetical comparison', () => {
        const matcher = tryParseAsMDataMatcherSpec('valueE(123.01)')
        expect(matcher!).toBeDefined()
        expect(matcher!.m('123.01')).toBe(true)
        expect(matcher!.m('123.1')).toBe(false)
        expect(matcher!.m('0123.01')).toBe(false)
        expect(matcher!.m('00123.000')).toBe(false)
        expect(matcher!.m('0000123.0001')).toBe(false)
    })
    it.each([
        'value()',
        'valueS()',
        'valueE()',
    ])('%s - an empty value is not a syntax error, it matches an empty string', (spec: string) => {
        const result = tryParseAsMDataMatcherSpec(spec)
        expect(result).toBeDefined()
        expect(result!.m('')).toBe(true)
        expect(result!.m(' ')).toBe(false)
        expect(result!.m(undefined)).toBe(false)
    })

    it.each([
        'any-value',
        '  any-value  ',
    ])('should reject the no longer supported %s matcher', (spec: string) => {
        expect(tryParseAsMDataMatcherSpec(spec)).toBeUndefined()
    })

    it('should return undefined for unknown matcher', () => {
        const result = tryParseAsMDataMatcherSpec('unknown-matcher')
        expect(result).toBeUndefined()
    })
})

describe('MDataMatcher - exact value matchers - syntax errors', () => {
    it.each([
        // For string matching an empty value is not a syntax error, e.g. value() matches an empty string
        'value(',
        'valueS(',
        'valueE)',
        'valueD()',
        'valueED()',
        'valueN()',
        'valueF()',
        'valueF(-1000)',
        'valueB()',
    ])('should correctly reject syntax error in %s', (spec) => {
        const matcher = tryParseAsMDataMatcherSpec(spec)
        expect(matcher).toBeUndefined()
    })
})

describe('MDataMatcher - value*() - special characters ) : and \\', () => {
    it.each([
        // escaped )
        ['value(Done \\(2024\\))', 'Done (2024)', true],   // escaping of the ( is optional
        ['value(Done \\(2024\\))', 'Done \\(2024)', false],
        ['value(Done (2024\\))', 'Done (2024)', true],
        ['value(Done (2024\\))', 'Done (2024', false],
        ['valueS(a\\)b)', 'a)b', true],
        ['valueE(a\\)b)', 'a)b', true],
        ['value(\\))', ')', true],
        ['value(\\)\\))', '))', true],

        // escaped :
        ['value(10\\:30)', '10:30', true],
        ['value(10\\:30)', '10\\:30', false],
        ['valueS(10\\:30)', '10:30', true],
        ['valueE(10\\:30)', '10:30', true],
        ['value(a matching\\: b)', 'a matching: b', true],

        // not escaped : is also accepted
        ['value(10:30)', '10:30', true],
        ['value(10:30)', '10', false],
        ['value(:)', ':', true],
        ['valueS(10:30)', '10:30', true],
        ['valueE(10:30)', '10:30', true],
        ['value(10:30\\:15)', '10:30:15', true],

        // in matchers with default value the first not escaped : is the separator
        ['valueD(10:30:none)', '10', true],
        ['valueD(10:30:none)', '10:30', false],
        ['valueD(10\\:30:10:30)', undefined, true],
        ['valueED(10\\:30:10:30)', undefined, true],
        ['valueD(10\\:30:none)', '10:30', true],
        ['valueD(10\\:30:none)', undefined, false],
        ['valueD(10\\:30:10\\:30)', undefined, true],
        ['valueD(a\\):a\\))', 'a)', true],
        ['valueD(a\\):a\\))', undefined, true],
        ['valueED(10\\:30:10\\:30)', '10:30', true],
        ['valueED(10\\:30:10\\:30)', undefined, true],
        ['valueED(\\)\\::\\)\\:)', undefined, true],

        // spaces in the value and in the default value are not trimmed
        ['valueD(a: none)', undefined, false],
        ['valueD(a: none)', 'a', true],
        ['valueD( : )', undefined, true],
        ['valueD(a:  )', undefined, false],
        ['valueED(a:  )', undefined, false],
        ['valueED(  :  )', undefined, true],
        ['valueED(  :  )', ' ', false],

        // \ is always an escape character, a literal \ has to be escaped
        ['value(a\\\\b)', 'a\\b', true],
        ['value(a\\\\b)', 'a\\\\b', false],
        ['value(a\\b)', 'ab', true],
        ['value(a\\b)', 'a\\b', false],
        ['value(\\\\)', '\\', true],
        ['value(a\\\\)', 'a\\', true],
        ['value(a\\\\\\))', 'a\\)', true],
        ['value(C:\\\\notes\\\\a)', 'C:\\notes\\a', true],
        ['valueE(a\\\\b)', 'a\\b', true],
        ['valueD(a\\\\:b)', 'a\\', true],  // the \ is escaped, hence the : is the separator
        ['valueD(a\\\\:a\\\\)', undefined, true],
        ['valueED(a\\\\b:a\\\\b)', undefined, true],
    ])('%s evaluated against %s should give %s', (spec: string, mdv: string|undefined, result: boolean) => {
        const matcher = tryParseAsMDataMatcherSpec(spec)
        expect(matcher).toBeDefined()
        expect(matcher!.m(mdv)).toBe(result)
    })
    it.each([
        // the default value is required
        'valueD(a:)',
        'valueD(:)',
        'valueD(a\\:b)',  // the only : is escaped, hence no default value
        'valueED(a:)',
        'valueED(:)',
        // missing closing )
        'value(a\\)',
        'valueD(a:b\\)',
    ])('should reject %s', (spec: string) => {
        expect(tryParseAsMDataMatcherSpec(spec)).toBeUndefined()
    })
    it('should reject the text after the not escaped )', () => {
        expect(tryParseAsMDataMatcherSpec('value(a\\)b) some text: (with) special characters')).toBeUndefined()
    })
})

describe('MDataMatcher - text before and after the matcher', () => {
    it.each([
        // other matcher being a part of the value
        ['valueE(see value(b\\))', 'see value(b)', true],
        ['valueE(see value(b\\))', 'b)', false],
        ['valueD(value(x\\):y)', 'value(x)', true],
        ['valueD(value(x\\):y)', 'x):y', false],
        ['value(any-value)', 'a', false],

        // whitespaces
        ['   value(a)', 'a', true],
        ['\tvalue(a)\t', 'a', true],
        ['valueD(a:b)   ', 'a', true],
    ])('%s evaluated against %s should give %s', (spec: string, mdv: any, result: boolean) => {
        const matcher = tryParseAsMDataMatcherSpec(spec)
        expect(matcher).toBeDefined()
        expect(matcher!.m(mdv)).toBe(result)
    })
    it.each([
        // text before the matcher
        'notvalue(a)',
        'not value(a)',
        '"value(a)"',
        '(value(a))',
        '- value(a)',
        'not valueN(5)',

        // malformed matcher followed by a correct one
        'valueX(a) then value(b)',
        'valueN(5.5) or value(a)',

        // any text after the matcher, comments included
        'valueN(5) // was value(a)',
        'valueE(01) instead of value(1)',
        'value(a) value(b)',
        'value(a)\tcomment',
        'value(a) //',
        'value(a) some remainder',
        'valueD(a:b) c',
        'valueN(5) b',
        'valueB(true) b',

        // no whitespace after the matcher
        'value(a)b',
        'value(a))',
        'value(a)//comment',
        'valueS(a)b',
        'valueE(a)b',
        'valueD(a:b)c',
        'valueED(a:b)c',
        'valueN(5)b',
        'valueF(5.0)b',
        'valueB(true)b',
    ])('should reject %s', (spec: string) => {
        expect(tryParseAsMDataMatcherSpec(spec)).toBeUndefined()
    })
})

describe('MDataMatcher - value*() - case sensitivity', () => {
    it.each([
        'Value(a)',
        'VALUE(a)',
        'values(a)',
        'valuee(a)',
        'valued(a:b)',
        'valueed(a:b)',
        'valueeD(a:b)',
        'valuen(5)',
        'ValueN(5)',
        'valuef(5.0)',
        'valueb(true)',
        'VALUEB(true)',
    ])('should reject the incorrect case of matcher name in %s', (spec: string) => {
        expect(tryParseAsMDataMatcherSpec(spec)).toBeUndefined()
    })
    it.each([
        ['valueN(1e3)', 1000],
        ['valueN(1E3)', 1000],
        ['valueF(1.0e3)', 1000],
        ['valueF(1.0E3)', 1000],
        ['valueB(TRUE)', true],
        ['valueB(faLSe)', false],
        ['valueB(Yes)', true],
        ['valueB(nO)', false],
    ])('should accept any case of the value in %s', (spec: string, mdv: any) => {
        const matcher = tryParseAsMDataMatcherSpec(spec)
        expect(matcher).toBeDefined()
        expect(matcher!.m(mdv)).toBe(true)
    })
})

describe('MDataMatcher - value*() - test-as-specification cases', () => {
    // The converters relevant for the type of matcher: [spec value converter, metadata value converter]
    const convertersOf = (spec: string) => {
        if (spec.startsWith('valueN(')) return [valueConverters.specToIntConverter, valueConverters.toIntConverter]
        if (spec.startsWith('valueF(')) return [valueConverters.specToFloatConverter, valueConverters.toFloatConverter]
        if (spec.startsWith('valueB(')) return [valueConverters.specToBooleanConverter, valueConverters.toBooleanConverter]
        return [valueConverters.specToStringConverter, valueConverters.toStringConverter]
    }

    it.each([
        ['value( )', ' ',],
        ['value(  )', '  '],
        ['valueS( )', ' '],
        ['valueS(  )', '  '],
        ['valueE()', ''],
        ['valueD(100:00100)', undefined],
        ['valueD(abc:abc)', undefined],
        ['valueED(abc:abc)', undefined],
        ['valueN(5)', '5'],
        ['valueN(5)', 5.9],
        ['valueF(1000.00000)', 1000],
        ['valueF(1000.00000)', 1000.0000000000],
        ['valueF(-1000.0)', -1000],
        ['valueF(-1000.0)', '-1.0e3'],
        ['valueF(-1000.0)', -1.0e3],
        ['valueF(-1000.0)', -1.0e+3],
        ['valueF(1.0)', true],
        ['valueF(0.0)', false],
        ['valueB(true)', true],
        ['valueB(1)', 'yes'],
    ])('the %s should match %s', (spec, mdv ) => {
        mockValueConverters()
        const matcher = tryParseAsMDataMatcherSpec(spec)
        expect(matcher).toBeDefined()
        expect(matcher!.m(mdv)).toBeTruthy()
        const [specValueConverter, mdvConverter] = convertersOf(spec)
        expect(specValueConverter).toHaveBeenCalled()
        expect(mdvConverter).toHaveBeenCalled()
    })

    it.each([
        ['valueB(trUe  )', true, R.MATCH],
        ['valueB(  falsE)', false, R.MATCH],
        ['valueB(yEs)', true, R.MATCH],
        ['valueB(No)', false, R.MATCH],
        ['valueB(true)', ['a', 1, false], R.NO_MATCH],
        ['valueB(false)', ['a', 1, false], R.NO_MATCH],
        ['valueB(1)', true, R.MATCH],
        ['valueB(0)', false, R.MATCH],
        ['valueB(0)', true, R.NO_MATCH],
        ['valueB(1)', false, R.NO_MATCH],
        ['valueB()', undefined, R.Err.SPEC_SYNTAX],
        ['valueB(abc)', undefined, R.Err.SPEC_SYNTAX],
        ['valueB( unknown )', undefined, R.Err.SPEC_SYNTAX],
        ['valueB(5)', undefined, R.Err.SPEC_VALUE],
        ['valueB(9)', undefined, R.Err.SPEC_VALUE],
    ])('valueB: the %s spec and %s - case type (%s)', (spec, mdv, caseType: string) => {
        mockValueConverters()
        const matcher = tryParseAsMDataMatcherSpec(spec)
        if (caseType === R.Err.SPEC_SYNTAX) {
            expect(matcher).toBeUndefined()
            expect(valueConverters.specToBooleanConverter).toHaveBeenCalledTimes(0)
            expect(valueConverters.toBooleanConverter).toHaveBeenCalledTimes(0)
        } else if (caseType === R.Err.SPEC_VALUE) {
            expect(matcher).toBeUndefined()
            expect(valueConverters.specToBooleanConverter).toHaveBeenCalledTimes(1)
            expect(valueConverters.toBooleanConverter).toHaveBeenCalledTimes(1)
        } else {
            expect(matcher).toBeDefined()
            expect(valueConverters.specToBooleanConverter).toHaveBeenCalledTimes(1)
            expect(valueConverters.toBooleanConverter).toHaveBeenCalledTimes(1)
            if (caseType === R.MATCH) {
                expect(matcher!.m(mdv)).toBeTruthy()
            } else if (caseType === R.NO_MATCH) {
                expect(matcher!.m(mdv)).toBeFalsy()
            } else {
                expect('Invalid test case').toBeFalsy()
            }
            expect(valueConverters.specToBooleanConverter).toHaveBeenCalledTimes(1)
            expect(valueConverters.toBooleanConverter).toHaveBeenCalledTimes(2)
        }
    })

    it.each([
        // value() and valueD() (string alphanumeric comparison)
        ['value()', '', R.MATCH],
        ['valueS()', '', R.MATCH],
        ['value( )', ' ', R.MATCH],
        ['value()', '   ', R.NO_MATCH],
        ['value(   )', '', R.NO_MATCH],
        ['valueS(   )', '', R.NO_MATCH],
        ['value(Abc)', 'Abc', R.MATCH],
        ['value(Abc)', 'ABC', R.MATCH],
        ['value(Abc)', ' Abc ', R.NO_MATCH],
        ['value(Abc)', 'Abcd', R.NO_MATCH],
        ['value(123)', 123, R.MATCH],
        ['value(  123)', 123, R.NO_MATCH],
        ['value(0123)', 123, R.MATCH],
        ['value(0123.456)', 123.456, R.MATCH],
        ['valueS(0123.456)', 123.456, R.MATCH],
        ['value(false)', false, R.MATCH],
        ['value(TrUe)', true, R.MATCH],
        ['value(  TrUe  )', true, R.NO_MATCH],
        ['value(true)', ['a', 1, false], R.NO_MATCH],
        ['value(false)', ['a', 1, false], R.NO_MATCH],
        ['value()', undefined, R.NO_MATCH],
        ['value(undefined)', undefined, R.NO_MATCH],
        ['value(0123.456.000)', 123.456, R.NO_MATCH],
        ['value(0123.456.001)', 123.456, R.NO_MATCH],
        ['value(0)', '0', R.MATCH],
        ['value(0)', '00000', R.MATCH],
        ['valueS(0)', '00000', R.MATCH],
        ['value(0)', 0, R.MATCH],
        ['value(0)', '', R.NO_MATCH],
        ['valueD(0:0)', '', R.NO_MATCH],
        ['valueD(0:0)', undefined, R.MATCH],
        ['value(0)', '', R.NO_MATCH],
        ['value(1)', '', R.NO_MATCH],
          // For string matching there are no syntax errors in the spec by definition
        //['value()', '', R.Err.SPEC_SYNTAX],
        //['value(abc)', '', R.Err.SPEC_SYNTAX],
        //['value( unknown )', '', R.Err.SPEC_SYNTAX],
        //['value(5)', '', R.Err.SPEC_VALUE],
        //['value(9)', '', R.Err.SPEC_VALUE],

        // valeE() and valueED() (string true alphabetical comparison)
        ['valueE()', '', R.MATCH],
        ['valueE()', undefined, R.NO_MATCH],
        ['valueED(:)', '', R.Err.SPEC_SYNTAX],
        ['valueED(:)', undefined, R.Err.SPEC_SYNTAX],
        ['valueE( )', ' ', R.MATCH],
        ['valueE()', '   ', R.NO_MATCH],
        ['valueE(   )', '', R.NO_MATCH],
        ['valueE(Abc)', 'Abc', R.MATCH],
        ['valueE(Abc)', 'ABC', R.MATCH],
        ['valueE(Abc)', ' Abc ', R.NO_MATCH],
        ['valueE(Abc)', 'Abcd', R.NO_MATCH],
        ['valueE(123)', 123, R.MATCH],
        ['valueE(  123)', 123, R.NO_MATCH],
        ['valueE(0123)', 123, R.NO_MATCH],
        ['valueE(0123.456)', 123.456, R.NO_MATCH],
        ['valueE(123.0456)', 123.456, R.NO_MATCH],
        ['valueE(false)', false, R.MATCH],
        ['valueE(TrUe)', true, R.MATCH],
        ['valueE(  TrUe  )', true, R.NO_MATCH],
        ['valueE(true)', ['a', 1, false], R.NO_MATCH],
        ['valueE(false)', ['a', 1, false], R.NO_MATCH],
        ['valueE()', undefined, R.NO_MATCH],
        ['valueE(undefined)', undefined, R.NO_MATCH],
        ['valueE(0123.456.000)', 123.456, R.NO_MATCH],
        ['valueE(0123.456.001)', 123.456, R.NO_MATCH],
        ['valueE(0)', '0', R.MATCH],
        ['valueE(0)', '00000', R.NO_MATCH],
        ['valueED(0:0)', '00000', R.NO_MATCH],
        ['valueE(0)', 0, R.MATCH],
        ['valueE(0)', '', R.NO_MATCH],
        ['valueED(0:000)', '', R.NO_MATCH],
        ['valueED(0:000)', undefined, R.NO_MATCH],
        ['valueED(000:000)', undefined, R.MATCH],
        ['valueE(0)', '', R.NO_MATCH],
        ['valueE(1)', '', R.NO_MATCH],

    ])('value*: the %s spec and >%s< - case type (%s)', (spec, mdv, caseType: string) => {
        mockValueConverters()
        const matcher = tryParseAsMDataMatcherSpec(spec)
        if (caseType === R.Err.SPEC_SYNTAX) {
            expect(matcher).toBeUndefined()
            expect(valueConverters.specToStringConverter).toHaveBeenCalledTimes(0)
            expect(valueConverters.toStringConverter).toHaveBeenCalledTimes(0)
        } else if (caseType === R.Err.SPEC_VALUE) {
            expect(matcher).toBeUndefined()
            expect(valueConverters.specToStringConverter).toHaveBeenCalledTimes(1)
            expect(valueConverters.toStringConverter).toHaveBeenCalledTimes(0)
        } else {
            expect(matcher).toBeDefined()
            expect(valueConverters.specToStringConverter).toHaveBeenCalledTimes(1)
            expect(valueConverters.toStringConverter).toHaveBeenCalledTimes(0) // specToStringConverter doesn't need string-to-string conversion
            if (caseType === R.MATCH) {
                expect(matcher!.m(mdv)).toBeTruthy()
            } else if (caseType === R.NO_MATCH) {
                expect(matcher!.m(mdv)).toBeFalsy()
            } else {
                expect('Invalid test case').toBeFalsy()
            }
            expect(valueConverters.specToStringConverter).toHaveBeenCalledTimes(1)
            expect(valueConverters.toStringConverter).toHaveBeenCalledTimes(1)
        }
    })

    it('value()) - closing parenthesis is not part of value and a whitespace is required after the matcher', () => {
        expect(tryParseAsMDataMatcherSpec('value())')).toBeUndefined()
    })


})

describe('MDataMatcher - value*() - test-as-specification negative cases', () => {
    it.each([
        ['value( )', '  ',],
        ['value(  )', ' '],
        ['valueS( )', '  '],
        ['valueS(  )', ' '],
        ['valueD(abc:abc)', ' '],
        ['valueD(abc:abc)', ''],
        ['valueE()', ' '],
        ['valueE()', undefined],
        ['valueED(abc:abc)', ' '],
        ['valueN(5)', ''],
        ['valueN(5)', 6],
        ['valueF(5.0)', ''],
        ['valueF(5.0)', 5.1],
        ['valueB(true)', ''],
        ['valueB(true)', undefined],
        ['valueB(true)', 0],
        ['valueB(true)', false],
        ['valueB(true)', ['a', 1, false]],
        ['valueB(false)', 'no-no'],
    ])('the %s should NOT match %s', (spec, mdv ) => {
        const matcher = tryParseAsMDataMatcherSpec(spec)
        expect(matcher).toBeDefined()
        expect(matcher!.m(mdv)).toBeFalsy()
    })
})

describe('MDataMatcher - not-empty-value', () => {
    it.each([
        ['a', true],
        [' a ', true],
        [0, true],
        [1, true],
        [false, true],
        [true, true],
        [['a'], true],
        [[''], true],  // a list with one element is not empty
        ['   ', true],  // a string containing only whitespaces is not empty
        ['\t', true],
        ['', false],
        [[], false],
        [undefined, false],  // no field or no value at all
    ])('evaluated against >%s< should give %s', (mdv: any, result: boolean) => {
        const matcher = tryParseAsMDataMatcherSpec('not-empty-value')
        expect(matcher).toBeDefined()
        expect(matcher!.m(mdv)).toBe(result)
    })
    it.each([
        '  not-empty-value  ',
        '\tnot-empty-value',
    ])('should accept whitespaces around >%s<', (spec: string) => {
        expect(tryParseAsMDataMatcherSpec(spec)?.m('a')).toBe(true)
    })
    it.each([
        'not-empty-value x',
        'x not-empty-value',
        'not-empty-value // comment',
        'not-empty-values',
        'not-empty-value()',
        'not-empty-value(a)',
        'Not-Empty-Value',
        'NOT-EMPTY-VALUE',
        'not empty value',
        'non-empty-value',
    ])('should reject %s', (spec: string) => {
        expect(tryParseAsMDataMatcherSpec(spec)).toBeUndefined()
    })
})

describe('MDataMatcher - contains*() list matchers', () => {
    it.each([
        // contains() - text, alphanumeric comparison
        ['contains(a)', ['a', 'b'], true],
        ['contains(a)', ['b', 'c'], false],
        ['contains(a)', ['A'], true],
        ['contains(a)', [], false],
        ['contains(a)', undefined, false],
        ['contains(001)', ['1'], true],
        ['contains(1)', [1, 2], true],
        ['contains(true)', [true], true],
        ['contains(a)', [null, 'a'], true],
        ['contains(a)', [['a']], false],  // nested lists are ignored
        ['contains( a)', ['a'], false],   // spaces are not trimmed
        ['contains( a)', [' a'], true],
        ['contains()', [''], true],
        ['contains()', ['a'], false],
        ['contains(a\\)b)', ['a)b'], true],
        ['contains(a,b)', ['a,b'], true],  // the , is a regular character in contains()
        ['contains(a,b)', ['a', 'b'], false],
        ['contains(a:b)', ['a:b'], true],

        // a single value is treated as a one-element list
        ['contains(a)', 'a', true],
        ['contains(a)', 'b', false],
        ['contains()', '', true],
        ['containsN(5)', 5, true],
        ['containsB(true)', true, true],

        // containsE() - text, true alphabetical comparison
        ['containsE(001)', ['1'], false],
        ['containsE(001)', ['001'], true],
        ['containsE(a)', ['A'], true],

        // containsD() and containsED() - default value for missing or empty metadata
        ['containsD(a:a)', undefined, true],
        ['containsD(a:b)', undefined, false],
        ['containsD(a:a)', [], false],  // an empty list is a value
        ['containsD(a:a)', ['b'], false],
        ['containsD(a:a)', '', false],
        ['containsD(a: a)', undefined, false],  // spaces are not trimmed
        ['containsD(a\\:b:a:b)', undefined, true],
        ['containsD(a\\:b:a:b)', ['a:b'], true],
        ['containsED(001:1)', undefined, false],
        ['containsED(001:001)', undefined, true],

        // containsN(), containsF(), containsB()
        ['containsN(5)', [1, 5.7], true],
        ['containsN(5)', ['5'], true],
        ['containsN(5)', [6], false],
        ['containsN( 5 )', [5], true],
        ['containsN(3000000000)', [3000000000], true],
        ['containsF(1.5)', [1.5, 2], true],
        ['containsF(1.5)', [1.6], false],
        ['containsB(true)', ['yes'], true],
        ['containsB(true)', [false, 0], false],
        ['containsB(no)', [false], true],

        // containsAny()
        ['containsAny(a,b)', ['b'], true],
        ['containsAny(a,b)', ['c', 'a'], true],
        ['containsAny(a,b)', ['c'], false],
        ['containsAny(a,b)', [], false],
        ['containsAny(a,b)', undefined, false],
        ['containsAny(a,b)', 'a', true],
        ['containsAny(a)', ['a'], true],
        ['containsAny(a, b)', ['b'], false],  // spaces are not trimmed
        ['containsAny(a, b)', [' b'], true],
        ['containsAny(a\\,b,c)', ['a,b'], true],
        ['containsAny(a\\,b,c)', ['a'], false],
        ['containsAny(a\\)b,c)', ['a)b'], true],
        ['containsAny(01,02)', ['1'], true],
        ['containsAnyE(01,02)', ['1'], false],
        ['containsAnyN(1, 2 ,3)', [3], true],
        ['containsAnyN(1,2)', [], false],
        ['containsAnyF(1.0,2.0)', [2], true],
        ['containsAnyB(true,false)', [0], true],
        ['containsAnyB(true)', [0], false],

        // containsAnyD() and containsAnyED()
        ['containsAnyD(a,b:x,y)', undefined, false],
        ['containsAnyD(a,b:b,y)', undefined, true],
        ['containsAnyD(a,b:x,y)', ['x'], false],
        ['containsAnyED(a:a)', undefined, true],
        ['containsAnyD(a\\:b,c:a:b)', undefined, true],

        // containsAll()
        ['containsAll(a,b)', ['b', 'a', 'c'], true],
        ['containsAll(a,b)', ['a'], false],
        ['containsAll(a,b)', 'a', false],
        ['containsAll(a,b)', [], false],
        ['containsAll(a)', 'a', true],
        ['containsAll(a,a)', ['a'], true],
        ['containsAllE(a,B)', ['A', 'b'], true],
        ['containsAllN(1,2)', [2.5, 1], true],
        ['containsAllF(1.0,2.0)', [1], false],
        ['containsAllB(true,false)', [true, false], true],
        ['containsAllB(true,false)', [true], false],

        // containsAllD() and containsAllED()
        ['containsAllD(a,b:a,b)', undefined, true],
        ['containsAllD(a,b:a)', undefined, false],
        ['containsAllED(a,b:b,a,c)', undefined, true],
        ['containsAllD(a,b:a,b)', ['a'], false],

        // whitespaces around
        ['  contains(a)  ', ['a'], true],
        ['\tcontainsAll(a,b)\t', ['a', 'b'], true],
    ])('%s evaluated against %s should give %s', (spec: string, mdv: any, result: boolean) => {
        const matcher = tryParseAsMDataMatcherSpec(spec)
        expect(matcher).toBeDefined()
        expect(matcher!.m(mdv)).toBe(result)
    })
    it.each([
        // malformed
        'contains(a',
        'contains(a))',
        'contains(a) b',
        'x contains(a)',
        'containsX(a)',
        'containsAnyX(a)',
        'containsAny[a,b]',

        // case-sensitive matcher name
        'Contains(a)',
        'containsany(a)',
        'containsALL(a)',
        'containsAnyn(1)',

        // empty values in lists
        'containsAny()',
        'containsAny(a,)',
        'containsAny(,a)',
        'containsAny(a,,b)',
        'containsAll()',
        'containsAll(a,)',
        'containsAnyE(a,)',
        'containsAllE()',

        // default value required and not empty
        'containsD(a)',
        'containsD(a:)',
        'containsED(a:)',
        'containsAnyD(a:)',
        'containsAnyD(a:b,)',
        'containsAnyD(:a)',
        'containsAllD(a,:b)',
        'containsAllED(a)',

        // number and boolean formats
        'containsN()',
        'containsN(1.5)',
        'containsN(a)',
        'containsF(1)',
        'containsAnyN()',
        'containsAnyN(1,)',
        'containsAnyN(1,,2)',
        'containsAnyN(1;2)',
        'containsAnyF(1,2.0)',
        'containsAllF()',
        'containsB(maybe)',
        'containsB(5)',
        'containsAnyB(true,5)',
        'containsAllB()',
    ])('should reject %s', (spec: string) => {
        expect(tryParseAsMDataMatcherSpec(spec)).toBeUndefined()
    })
})

describe('MDataMatcher - range matchers - syntax and edge cases', () => {
    it.each([
        // escaping in text edges
        ['range[a\\,b,c]', 'a,b', true],
        ['range[a\\,b,c]', 'a', false],
        ['range(,a\\)b]', 'a)b', true],
        ['range[\\]x,\\]x]', ']x', true],
        ['range[a\\\\b,a\\\\b]', 'a\\b', true],
        ['rangeE[a\\,b, c\\]d]', 'b', true],
        ['rangeE[a\\,b, c\\]d]', 'c]d', true],
        ['rangeE[a\\,b, c\\]d]', 'c]e', false],
        ['range[\\a,\\b]', 'a', true],  // escaping of other characters is optional

        // edges are trimmed, escaped whitespaces are preserved
        ['rangeE[  a  ,  a  ]', 'a', true],
        ['rangeE[\\ a,\\ a]', ' a', true],
        ['rangeE[\\ a,\\ a]', 'a', false],
        ['rangeE[a\\ ,a\\ ]', 'a ', true],
        ['rangeE[a\\ ,a\\ ]', 'a', false],
        ['rangeE[a\\\\ ,a\\\\ ]', 'a\\', true],  // escaped \ followed by a not escaped space

        // metadata value is not trimmed
        ['rangeE[a,a]', ' a', false],
        ['rangeE[a,a]', 'a ', false],

        // empty edges mean no limit
        ['range(,)', 'anything', true],
        ['range( , )', 'anything', true],
        ['range(,)', undefined, false],
        ['rangeN(,)', 5, true],
        ['rangeN( , 10]', -1e6, true],
        ['rangeF(,)', 1.5, true],
        ['rangeF(,)', 'abc', false],

        // zero as edge or value
        ['range[0,0]', 0, true],
        ['range(0,)', 0, false],
        ['rangeN[0,0]', 0, true],
        ['rangeN(,0]', 0, true],
        ['rangeF[0.0,0.0]', 0, true],
        ['range(,123)', 0, true],
        ['rangeN(,123)', 0, true],

        // number formats, the same as for valueN() and valueF()
        ['rangeN[+1,1e1]', 10, true],
        ['rangeN[1E1,]', 9, false],
        ['rangeF[-1.5e1,+1.5]', -15, true],
        ['rangeF[-1.5E1,+1.5]', 1.6, false],

        // integers beyond 32 bits
        ['rangeN[3000000000,3000000001)', 3000000000.9, true],
        ['rangeN[3000000000,3000000001)', 3000000001, false],
        ['rangeN[-3000000001,-3000000000]', -3000000000.5, true],

        // other types of metadata values
        ['range[0,10]', 5, true],
        ['range[a,b]', ['a'], false],
        ['rangeN[0,10]', true, true],
        ['rangeN[2,10]', true, false],
        ['rangeN[0,10]', 'abc', false],
        ['range[false,true]', false, true],
        ['rangeF[0.0,1.0]', undefined, false],

        // reversed range never matches
        ['rangeN[10,1]', 5, false],
        ['range[b,a]', 'a', false],

        // whitespaces around
        ['  rangeN[1,2]  ', 1, true],
        ['\trange[a,b]\t', 'a', true],
    ])('%s evaluated against %s should give %s', (spec: string, mdv: any, result: boolean) => {
        const matcher = tryParseAsMDataMatcherSpec(spec)
        expect(matcher).toBeDefined()
        expect(matcher!.m(mdv)).toBe(result)
    })
    it.each([
        // a lone sign is not a number
        'rangeN[-,1]',
        'rangeN[1,-]',
        'rangeN[+,]',
        'rangeF[-,1.0]',

        // not escaped special characters in text edges
        'range[a,b,c]',
        'range[a,b)c]',
        'range[a]b,c]',
        'range[a(b,c)d]',
        'range[a\\,b]',
        'range[a,b',
        'range[a,b\\]',
        'range[a,b\\)',

        // text before or after the matcher
        'not range[a,b]',
        'xrangeE[a,b]',
        'range[a,b] comment',
        'range[a,b]x',
        'rangeN[1,2] // comment',
        'rangeF[1.0,2.0])',

        // case-sensitive matcher name
        'Range[a,b]',
        'rangee[a,b]',
        'rangen[1,2]',
        'RANGEF[1.0,2.0]',

        // other brackets or no brackets
        'range{a,b}',
        'range<a,b>',
        'range a,b',
        'range[a;b]',

        // number formats
        'rangeN[1.5,2]',
        'rangeN[1,2.0]',
        'rangeF[1,2.0]',
        'rangeF[1.0,2]',
        'rangeN[0x10,2]',
        'rangeF[1.0e,2.0]',
    ])('should reject %s', (spec: string) => {
        expect(tryParseAsMDataMatcherSpec(spec)).toBeUndefined()
    })
})

describe('MDataMatcher - range matcher', () => {
    it.each([
        // Default alphabetical comparison
        ['range[aaa,bbb)', 'aaa', true],
        ['range[ aaa, bbb)', 'aax', true],
        ['range[aaa  ,bbb  )', 'aa', false],
        ['range[ aaa , bbb )', 'bbb', false],
        ['range(  aaa,bbb]', 'aaaa', true],
        ['range(aaa  ,bbb]', 'bbb', true],
        ['range(aaa,  bbb]', 'aaa', false],
        ['range(  aaa  ,  bbb  ]', 'bbc', false],
        ['range(,456)', '1', true],
        ['range(,456)', '456', false],
        ['range(,456)', '0456', false],
        ['range(,456)', '1000', false],
        ['range(123,)', '1', false],
        ['range(123,)', '01', false],
        ['range(123,)', '123', false],
        ['range(123,)', '0123', false],
        ['range(123,)', '1000', true],

        // True alphabetical comparison
        ['rangeE(,456)', '1', true],
        ['rangeE(,456)', '456', false],
        ['rangeE(,456)', '0456', true],
        ['rangeE(,456)', '1000', true],
        ['rangeE(123,)', '1', false],
        ['rangeE(123,)', '01', false],
        ['rangeE(123,)', '123', false],
        ['rangeE(123,)', '124', true],
        ['rangeE(123,)', '0123', false],
        ['rangeE(123,)', '1000', false],

        // Trickier cases
        ['range[2025-02-17,2025-02-17]', '2025-02-17', true],
        ['range[2025-02-17,2025-02-17]', '2025-2-17', true],
        ['range[2025-02-17,2025-02-17]', '002025-2-017', true],

        ['rangeE[2025-02-17,2025-02-17]', '2025-02-17', true],
        ['rangeE[2025-02-17,2025-02-17]', '2025-2-17', false],
        ['rangeE[2025-02-17,2025-02-17]', '002025-2-017', false],

        // Edge cases
        ['range(1,1)', '1', false],
        ['range[1,1)', '1', false],
        ['range(1,1]', '1', false],
        ['range[1,1]', '1', true],
        ['range(,)', '1', true],
        ['range(,)', '', true],
        ['range(,)', 'anything', true],

        // range[-1,1] is not what you would expect, it is not numerical comparison
        ['range[-1,1]', '-10', true],
        ['range[-1,1]', '-2', true],
        ['range[-1,1]', '-1', true],
        ['range[-1,1]', '0', true],
        ['range[-1,1]', '1', true],
        ['range[-1,1]', '2', false],
    ])('should correctly parse range matcher %s and evaluate against %s', (spec, value, result) => {
        const matcher = tryParseAsMDataMatcherSpec(spec)
        expect(matcher).toBeDefined()
        expect(matcher!.m(value)).toBe(result)
    })
    it.each([
        // Numerical ranges

        // rangeN[-1,1] is exactly what you would expect, numerical comparison
        ['rangeN[-1,1]', '-10', false],
        ['rangeN[-1,1)', '-2', false],
        ['rangeN[-1,1)', '-1', true],
        ['rangeN(-1,1)', '0', true],
        ['rangeN(-1,1]', '1', true],
        ['rangeN[-1,1]', '2', false],

            // tricky - mdata value interpreted as integer
        ['rangeN[-1,1]', '1.0', true],
        ['rangeN[-1,1]', '1.1', true],
        ['rangeN[-1,1]', '-1.2', true],

        // rangeF[-1.5,1.5] is numerical, floating point correct behavior
        ['rangeF[-1.0,1.0]', '-10', false],
        ['rangeF[-1.0,1.0]', '-1.0', true],
        ['rangeF[-1.0,1.0]', '-1.1', false],
        ['rangeF[-1.0,1.0]', '1.1', false],
        ['rangeF[-10.0,11.0]', '-10.1', false],
        ['rangeF(-1.0,1.0]', '-2', false],
        ['rangeF(-0.456,1.0]', '-0.455', true],
        ['rangeF(-0.456,2.0]', '-0.456', false],
        ['rangeF[-0.456,0.999]', '-0.456', true],
        ['rangeF(-0.456,444.4]', '-0.457', false],

        // reverse range spec - always false
        ['rangeF[1.0,-1.0]', '0', false],

        // partial ranges and zero as range
        ['rangeF(,123.0)', '0', true],
        ['rangeF[123.0,456.0]', '0', false],
        ['rangeF(456.0,)', '0', false],
        ['range(0,0)', '0', false],
        ['range[0,0]', '0', true],
        ['rangeN(0,0)', '0', false],
        ['rangeN[0,0]', '0', true],
        ['range(0,0)', '0', false],
        ['range[0,0]', '0', true],
        ['range(0,10)', '10', false],
        ['range[0,10]', '10', true],
        ['rangeN(0,10)', '10', false],
        ['rangeN[0,10]', '10', true],

        // NaN and non-float or not-numeric values
        ['rangeF[1000.1,1000.999]', '', false],
        ['rangeF[1000.1,1000.999]', 'abc', false],
        ['rangeF[1000.1,1000.999]', '+1000.12bvcs', true],
        ['rangeF[-1000.1,1000.999]', '-.0', true],
        ['rangeF[-1000.1,1000.999]', '0.', true],

    ])('should correctly parse numerical range matcher %s and evaluate against %s', (spec, value, result) => {
        const matcher = tryParseAsMDataMatcherSpec(spec)
        expect(matcher).toBeDefined()
        expect(matcher!.m(value)).toBe(result)
    })
    it.each([
        // invalid rangeN full explicit [-]N format required
        'rangeN[1.,1]',
        'rangeN[1.,1.1]',
        'rangeN[1.1,1.]',
        'rangeN[-1.,1.]',
        'rangeN[-1.,-1.]',
        'rangeN[0,.1]',

        // invalid rangeF syntax - full explicit [-]N.N format required
        'rangeF[1,1]',
        'rangeF[1.,1.1]',
        'rangeF[1.1,1.]',
        'rangeF[-1.,1.]',
        'rangeF[-1.,-1.]',
        'rangeF[.0,.1]',
        'rangeF[.,1.0]',

    ])('should not parse not strictly formatted rangeN or rangeF matcher %s ', (spec) => {
        const matcher = tryParseAsMDataMatcherSpec(spec)
        expect(matcher).toBeUndefined()
    })
})

/*
Test cases coverage check list
1. Test converters, all cases
2. Test exact value matchers if they invoke the converter and the matching logic correctly, minimal cases

- string matcher:
  - true alphabetical
    - negative: numbers are treated literally hence 010 doesn't match 10
  - alphabetical
    - positive: 010 matches 10 and similar
    - negative: 020.030 doesn't match 20.3 and similar

- string matcher with default:
  - 2 positive cases: string,
  - 2 negative cases

- int matcher
  - positive: expecting int format, various examples (100, 00001, -000003, 0)
     - positive: partial parsing of string, e.g. 100.34 -> 100. 1000abc -> 1000, -3434xyz -> -3434
  - negative: invalid formats of spec, non-float values of mdata (strings not convertible to float, NaN, Infinity)

- float matcher
  - positive: expecting full float format plus scientific notation, various examples
  - negative: invalid formats of spec, non-float values of mdata (strings not convertible to float, NaN, Infinity)

- bool matcher
  - various conversions to bool
    - positive, in spec and in mdv
    - negative, in spec and in mdv

For ranges:
    - assume reuse of logic exact matches - can it be covered by test?
    - then only test the range logic itself


 */
