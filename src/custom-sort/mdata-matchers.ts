import {CollatorCompare, CollatorTrueAlphabeticalCompare} from "./custom-sort";
import {
    MDataValueType,
    SNB,
    MDVConverter,
    SpecValueConverter,
    ValueConverters
} from "./value-converters";

export interface MDataMatcher {
    (mdataValue: MDataValueType|undefined): boolean
}

export type SorNorB<T = SNB> = T extends number ? number : (T extends string ? string : boolean)
export type CompareFn<T = SNB> = (a: T, b: T) => number

export interface MDataMatcherFactory<T extends SNB> {
    (specsMatch: RegExpMatchArray, compareFn: CompareFn<SorNorB<T>>): MDataMatcher|undefined
}

interface ValueMatcherSpec<T extends SNB> {
    specPattern: RegExp,
    valueMatcherFnFactory: MDataMatcherFactory<SorNorB<T>>
    compareFn: CompareFn<SorNorB<T>>
    unitTestsId: string
}

// Syntax sugar to enforce TS type checking on matchers configurations
function newStringValueMatcherSpec(vc: ValueConverters, unitTestId: string, regex: RegExp, trueAlphabetical?: boolean): ValueMatcherSpec<string> {
    return {
        specPattern: regex,
        valueMatcherFnFactory: getPlainValueMatcherFnFactory<string>(vc.specToStringConverter.bind(vc), vc.toStringConverter.bind(vc)),
        compareFn: trueAlphabetical ? CollatorTrueAlphabeticalCompare : CollatorCompare,
        unitTestsId: unitTestId
    }
}
function newNumberValueMatcherSpec(vc: ValueConverters, unitTestId: string, regex: RegExp, representative: number): ValueMatcherSpec<number> {
    const isInt: boolean = Number.isInteger(representative)
    return {
        specPattern: regex,
        valueMatcherFnFactory: getPlainValueMatcherFnFactory<number>(
            isInt ? vc.specToIntConverter.bind(vc) : vc.specToFloatConverter.bind(vc),
            isInt ? vc.toIntConverter.bind(vc) : vc.toFloatConverter.bind(vc)
        ),
        compareFn: isInt ? CompareIntFn : CompareFloatFn,
        unitTestsId: unitTestId
    }
}

function newBooleanValueMatcherSpec(vc: ValueConverters, unitTestId: string, regex: RegExp): ValueMatcherSpec<boolean> {
    return {
        specPattern: regex,
        valueMatcherFnFactory: getPlainValueMatcherFnFactory<boolean>(vc.specToBooleanConverter.bind(vc), vc.toBooleanConverter.bind(vc)),
        compareFn: CompareBoolFn,
        unitTestsId: unitTestId
    }
}

function newStringRangeMatcherSpec(vc: ValueConverters, unitTestId: string, regex: RegExp, trueAlphabetical?: boolean): ValueMatcherSpec<string> {
    return {
        specPattern: regex,
        valueMatcherFnFactory: getRangeMatcherFnFactory<string>(vc.specToStringConverter.bind(vc), vc.toStringConverter.bind(vc), true /* text edges */),
        compareFn: trueAlphabetical ? CollatorTrueAlphabeticalCompare : CollatorCompare,
        unitTestsId: unitTestId
    }
}
function newNumberRangeMatcherSpec(vc: ValueConverters, unitTestId: string, regex: RegExp, representative: number): ValueMatcherSpec<number> {
    const isInt: boolean = Number.isInteger(representative)
    return {
        specPattern: regex,
        valueMatcherFnFactory: getRangeMatcherFnFactory<number>(
            isInt ? vc.specToIntConverter.bind(vc) : vc.specToFloatConverter.bind(vc),
            isInt ? vc.toIntConverter.bind(vc) : vc.toFloatConverter.bind(vc),
            false /* numeric edges */
        ),
        compareFn: isInt ? CompareIntFn : CompareFloatFn,
        unitTestsId: unitTestId
    }
}

function newNotEmptyValueMatcherSpec(unitTestId: string, regex: RegExp): ValueMatcherSpec<string> {
    return {
        specPattern: regex,
        valueMatcherFnFactory: () => isNotEmptyValue,
        compareFn: CollatorCompare, // Not used
        unitTestsId: unitTestId
    }
}

export interface MDataMatcherParseResult {
    m: MDataMatcher
}

// A matcher has to be the only content of the spec, only whitespaces are allowed before and after it
//    No remaining text is allowed, also no comments. A comment can be put in a separate line, above the spec

// Inside a text value the \ is always an escape character: \ followed by any character gives that character
//    The ) and \ have to be escaped: \) and \\ whereas escaping of any other character is optional
//    The exception is the value followed by a default value, there the first not escaped : is the separator
//    The default value is required, it can't be empty
//    Leading and trailing spaces are not trimmed, they are part of the value and of the default value
const VALUE_MATCHER_REGEX = /^\s*value\(((?:[^)\\]|\\.)*)\)\s*$/  // 001 === 1
const STR_VALUE_MATCHER_REGEX = /^\s*valueS\(((?:[^)\\]|\\.)*)\)\s*$/  // 001 === 1
const VALUE_MATCHER_WITH_DEFAULT_REGEX = /^\s*valueD\(((?:[^):\\]|\\.)*):(?!\))((?:[^)\\]|\\.)*)\)\s*$/  // 001 === 1
const VALUE_TRUE_ALPHABETIC_MATCHER_REGEX = /^\s*valueE\(((?:[^)\\]|\\.)*)\)\s*$/  // 001 != 1
const VALUE_TRUE_ALPHABETIC_MATCHER_WITH_DEFAULT_REGEX = /^\s*valueED\(((?:[^):\\]|\\.)*):(?!\))((?:[^)\\]|\\.)*)\)\s*$/  // 001 != 1

const unescapeTextValue = (s: string|undefined): string|undefined => s?.replace(/\\(.)/g, '$1')

// The names of matchers are case-sensitive, the numeric and boolean values are not (1e3 and 1E3, true and True)
const INT_VALUE_MATCHER_REGEX = /^\s*valueN\(\s*([-+]?\d+(?:[eE][-+]?\d+)?)\s*\)\s*$/
const FLOAT_VALUE_MATCHER_REGEX = /^\s*valueF\(\s*([-+]?\d+\.\d+(?:[eE][-+]?\d+)?)\s*\)\s*$/
const BOOL_VALUE_MATCHER_REGEX = /^\s*valueB\(\s*([tT][rR][uU][eE]|[fF][aA][lL][sS][eE]|[yY][eE][sS]|[nN][oO]|\d)\s*\)\s*$/  // for \d only 0 or 1 are accepted, intentionally \d spec here

// The metadata field is present and has a not empty value
//    Empty are: no value at all (e.g. 'status:'), an empty string and an empty list
//    Not empty are e.g. 0, false and a string containing only whitespaces
const NOT_EMPTY_VALUE_MATCHER_REGEX = /^\s*not-empty-value\s*$/

const isNotEmptyValue = (mdataValue: MDataValueType|undefined): boolean => {
    if (mdataValue === undefined) return false
    if ('string' === typeof mdataValue) return mdataValue !== ''
    if (Array.isArray(mdataValue)) return mdataValue.length > 0
    return true
}

function getPlainValueMatcherFnFactory<T extends SNB>(specValueConverter: SpecValueConverter<SorNorB<T>>, mdvConverter: MDVConverter<SorNorB<T>>): MDataMatcherFactory<T> {
    return (specsMatch: RegExpMatchArray, compareFn: CompareFn<SorNorB<T>>): MDataMatcher|undefined => {
        const EXACT_VALUE_IDX = 1 // Related to the spec regexp
        const DEFAULT_MDATA_VALUE_FOR_EMPTY_VALUE_IDX = 2 // Related to the spec regexp
        const expectedValueString: string|undefined = unescapeTextValue(specsMatch[EXACT_VALUE_IDX]) // Intentionally not trimming here - string matchers support spaces
        const expectedValue: SorNorB<T>|undefined = specValueConverter(expectedValueString)
        if (expectedValue===undefined) {
            return undefined  // syntax error in expected value in spec
        }
        const defaultMDataValue: string|undefined = unescapeTextValue(specsMatch[DEFAULT_MDATA_VALUE_FOR_EMPTY_VALUE_IDX]) // Intentionally not trimming here
        return (mdataValue: MDataValueType | undefined): boolean => {
            const mdvToUse = mdataValue !== undefined ? mdataValue : defaultMDataValue
            const mdv = mdvConverter(mdvToUse)
            if (mdv === undefined) {
                return false // empty metadata value does not match any expected value
            }
            return compareFn(mdv, expectedValue) === 0
        }
    }
}

// Same rules as for value*() matchers: the matcher has to be the only content of the spec and the matcher name is case-sensitive
//    [ and ] mean an inclusive edge, ( and ) an exclusive one. An empty edge means no limit on that side
/*
 range(aaa,bbb)
 range[aaa,bbb)
 range(, x)
 range( y, ]
 */
const RANGE_MATCHER_REGEX = /^\s*range([[(])((?:[^,)\]\\]|\\.)*),((?:[^,)\]\\]|\\.)*)([)\]])\s*$/
const RANGE_TRUE_ALPHABETIC_MATCHER_REGEX = /^\s*rangeE([[(])((?:[^,)\]\\]|\\.)*),((?:[^,)\]\\]|\\.)*)([)\]])\s*$/
// Number formats the same as for valueN() and valueF()
const RANGE_NUMERIC_MATCHER_REGEX_INT = /^\s*rangeN([[(])\s*([-+]?\d+(?:[eE][-+]?\d+)?)?\s*,\s*([-+]?\d+(?:[eE][-+]?\d+)?)?\s*([)\]])\s*$/
const RANGE_NUMERIC_MATCHER_REGEX_FLOAT = /^\s*rangeF([[(])\s*([-+]?\d+\.\d+(?:[eE][-+]?\d+)?)?\s*,\s*([-+]?\d+\.\d+(?:[eE][-+]?\d+)?)?\s*([)\]])\s*$/

const CompareIntFn: CompareFn<number> = (a: number, b: number) => a - b
const CompareFloatFn: CompareFn<number> = (a: number, b: number) => a - b
const CompareBoolFn: CompareFn<boolean> = (a: boolean, b: boolean) => a === b ? 0 : (a ? 1 : -1)

// Inside a text range edge the \ is always an escape character: \ followed by any character gives that character
//    The , ) ] and \ have to be escaped: \, \) \] and \\ whereas escaping of any other character is optional
//    The edge is trimmed, an escaped whitespace is preserved, e.g. range[\ a, b] starts with ' a'
const unescapeAndTrimTextRangeEdge = (s: string|undefined): string => {
    const tokens: Array<string> = s?.match(/\\[^]|[^]/g) ?? []  // escaped characters are two-character tokens
    const isNotEscapedWhitespace = (t: string|undefined) => t !== undefined && t.length === 1 && t.trim() === ''
    while (isNotEscapedWhitespace(tokens[0])) tokens.shift()
    while (isNotEscapedWhitespace(tokens[tokens.length-1])) tokens.pop()
    return tokens.map((t) => t.length === 2 ? t[1] : t).join('')
}

enum RangeEdgeType { INCLUSIVE, EXCLUSIVE}
function getRangeMatcherFnFactory<T extends SNB>(specValueConverter: SpecValueConverter<SorNorB<T>>, mdvConverter: MDVConverter<SorNorB<T>>, textEdges: boolean): MDataMatcherFactory<T> {
    return (specsMatch: RegExpMatchArray, compareFn: CompareFn<SorNorB<T>>): MDataMatcher|undefined => {
        const RANGE_START_TYPE_IDX = 1
        const RANGE_START_IDX = 2
        const RANGE_END_IDX = 3
        const RANGE_END_TYPE_IDX = 4
        // An empty edge means an open range on that side. A not empty edge which can't be converted is a syntax error in spec
        const edgeValue = (edge: string|undefined): SorNorB<T>|undefined|null => {
            const edgeSpec: string = textEdges ? unescapeAndTrimTextRangeEdge(edge) : (edge ?? '').trim()
            return edgeSpec === '' ? undefined : (specValueConverter(edgeSpec) ?? null)
        }
        const rangeStartType: RangeEdgeType = specsMatch[RANGE_START_TYPE_IDX] === '(' ? RangeEdgeType.EXCLUSIVE : RangeEdgeType.INCLUSIVE
        const rangeStartValue: SorNorB<T>|undefined|null = edgeValue(specsMatch[RANGE_START_IDX])
        const rangeEndValue: SorNorB<T>|undefined|null = edgeValue(specsMatch[RANGE_END_IDX])
        const rangeEndType: RangeEdgeType = specsMatch[RANGE_END_TYPE_IDX] === ')' ? RangeEdgeType.EXCLUSIVE : RangeEdgeType.INCLUSIVE
        if (rangeStartValue === null || rangeEndValue === null) {
            return undefined  // syntax error in range edge in spec
        }
        return (mdataValue: MDataValueType|undefined): boolean => {
            const mdv: SorNorB<T>|undefined = mdvConverter(mdataValue)  // Intentionally not trimming here, same as for value() matchers
            let rangeStartMatched = mdv!==undefined
            if (mdv!==undefined && rangeStartValue!==undefined) {  // rangeStartValue can be '0' or numeric 0
                if (rangeStartType === RangeEdgeType.INCLUSIVE) {
                    rangeStartMatched = compareFn (mdv, rangeStartValue) >= 0
                } else {
                    rangeStartMatched = compareFn (mdv, rangeStartValue) > 0
                }
            }
            let rangeEndMatched = mdv!==undefined
            if (mdv!==undefined && rangeEndValue!==undefined) { // rangeEndValue can be '0' or numeric 0
                if (rangeEndType === RangeEdgeType.INCLUSIVE) {
                    rangeEndMatched = compareFn (mdv, rangeEndValue) <= 0
                } else {
                    rangeEndMatched = compareFn (mdv, rangeEndValue) < 0
                }
            }

            return rangeStartMatched && rangeEndMatched
        }
    }
}

let valueMatchersCache: ValueMatcherSpec<SNB>[]|undefined = undefined

const valueConverters = new ValueConverters()

// Dependency injection of valueConverters for unit testing purposes
function getValueMatchers(vc?: ValueConverters) {
    return valueMatchersCache ??=  [
        newStringValueMatcherSpec(vc ?? valueConverters, 'value', VALUE_MATCHER_REGEX),
        newStringValueMatcherSpec(vc ?? valueConverters, 'valueS', STR_VALUE_MATCHER_REGEX),
        newStringValueMatcherSpec(vc ?? valueConverters, 'valueD', VALUE_MATCHER_WITH_DEFAULT_REGEX),
        newStringValueMatcherSpec(vc ?? valueConverters, 'valueE', VALUE_TRUE_ALPHABETIC_MATCHER_REGEX, true),
        newStringValueMatcherSpec(vc ?? valueConverters, 'valueED', VALUE_TRUE_ALPHABETIC_MATCHER_WITH_DEFAULT_REGEX, true),
        newNumberValueMatcherSpec(vc ?? valueConverters, 'valueN', INT_VALUE_MATCHER_REGEX, 1 /* type representative */),
        newNumberValueMatcherSpec(vc ?? valueConverters, 'valueF', FLOAT_VALUE_MATCHER_REGEX, 1.1 /* type representative */),
        newBooleanValueMatcherSpec(vc ?? valueConverters, 'valueB', BOOL_VALUE_MATCHER_REGEX),
        // Range matchers
        newStringRangeMatcherSpec(vc ?? valueConverters, 'range', RANGE_MATCHER_REGEX),
        newStringRangeMatcherSpec(vc ?? valueConverters, 'rangeE', RANGE_TRUE_ALPHABETIC_MATCHER_REGEX, true),
        newNumberRangeMatcherSpec(vc ?? valueConverters, 'rangeN', RANGE_NUMERIC_MATCHER_REGEX_INT, 1 /* type representative */),
        newNumberRangeMatcherSpec(vc ?? valueConverters, 'rangeF', RANGE_NUMERIC_MATCHER_REGEX_FLOAT, 1.1 /* type representative */),
        newNotEmptyValueMatcherSpec('not-empty-value', NOT_EMPTY_VALUE_MATCHER_REGEX),
    ]
}

export const tryParseAsMDataMatcherSpec = (s: string): MDataMatcherParseResult|undefined => {
    // Simplistic initial implementation of the idea, not closing the way to more complex implementations
    for (const matcherSpec of getValueMatchers()) {
        const match = s.match(matcherSpec.specPattern)
        if (match) {
            const mdMatcher: MDataMatcher|undefined = matcherSpec.valueMatcherFnFactory(match, matcherSpec.compareFn)
            return mdMatcher ? { m: mdMatcher } : undefined
        }
    }
    return undefined
}

export const _unitTests = {
    getMatchers(vc: ValueConverters) {
        // The matchers are cached at first use, possibly by an earlier unit test with the default converters.
        //    Drop the cache so that the matchers are rebuilt with the injected (e.g. mocked) converters
        valueMatchersCache = undefined
        const valueMatchers = getValueMatchers(vc)
        return {
            matcherFn_value: valueMatchers.find((it) => it.unitTestsId === 'value'),
            matcherFn_valueS: valueMatchers.find((it) => it.unitTestsId === 'valueS'),
            matcherFn_valueD: valueMatchers.find((it) => it.unitTestsId === 'valueD'),
            matcherFn_valueE: valueMatchers.find((it) => it.unitTestsId === 'valueE'),
            matcherFn_valueED: valueMatchers.find((it) => it.unitTestsId === 'valueED'),
            matcherFn_valueN: valueMatchers.find((it) => it.unitTestsId === 'valueN'),
            matcherFn_valueF: valueMatchers.find((it) => it.unitTestsId === 'valueF'),
            matcherFn_valueB: valueMatchers.find((it) => it.unitTestsId === 'valueB'),
            matcherFn_range: valueMatchers.find((it) => it.unitTestsId === 'range'),
            matcherFn_rangeE: valueMatchers.find((it) => it.unitTestsId === 'rangeE'),
            matcherFn_rangeN: valueMatchers.find((it) => it.unitTestsId === 'rangeN'),
            matcherFn_rangeF: valueMatchers.find((it) => it.unitTestsId === 'rangeF'),
            matcherFn_notEmptyValue: valueMatchers.find((it) => it.unitTestsId === 'not-empty-value'),
        }
    }
}
