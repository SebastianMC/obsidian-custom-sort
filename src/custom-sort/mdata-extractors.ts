import {
    DateFormatUsage,
    getDateFormatSpec
} from "./matchers";
import {NormalizerFn} from "./custom-sort-types";

export interface MDataExtractor {
    (mdataValue: any): string|undefined  // metadata values can be also numbers, booleans or lists
}

export interface MDataExtractorParseResult {
    m: MDataExtractor
    remainder: string
}

function getGenericPlainRegexpExtractorFn(extractorRegexp: RegExp, extractedValueNormalizer: NormalizerFn) {
    return (mdataValue: any): string | undefined => {
        // Not only text, e.g. the not quoted 20240315 is a number in YAML. The text representation is used, the same as for sorting
        const hasMatch = String(mdataValue ?? '').match(extractorRegexp)
        // The first matching group, if present, is the extracted value (the regexp can guard the boundaries outside the group)
        const extracted: string | undefined = hasMatch ? (hasMatch[1] ?? hasMatch[0]) : undefined
        if (extracted) {
            return extractedValueNormalizer(extracted) ?? undefined
        } else {
            return undefined
        }
    }
}

const DateExtractorPrefix = 'date('
const DateExtractorSuffix = ')'

// Cached by canonical date format, to always return the same function for the same date format
const dateExtractorFnsCache: Map<string, MDataExtractor> = new Map()

// Generic date extractor, e.g. date(dd/mm/yyyy), date(yyyy-mm-dd), date(Mmm dd yyyy), date(yymmdd), see getDateFormatSpec()
const getDateExtractorFn = (dateFormat: string): MDataExtractor | undefined => {
    const dateFormatSpec = getDateFormatSpec(dateFormat, DateFormatUsage.Extractor)
    if (!dateFormatSpec) {
        return undefined
    }
    let extractorFn = dateExtractorFnsCache.get(dateFormatSpec.canonicalFormat)
    if (!extractorFn) {
        extractorFn = getGenericPlainRegexpExtractorFn(new RegExp(dateFormatSpec.regexStr, 'i'), dateFormatSpec.normalizerFn)
        dateExtractorFnsCache.set(dateFormatSpec.canonicalFormat, extractorFn)
    }
    return extractorFn
}

export const tryParseAsMDataExtractorSpec = (s: string): MDataExtractorParseResult|undefined => {
    const spec = s.trim()
    if (spec.startsWith(DateExtractorPrefix)) {
        const suffixIdx = spec.indexOf(DateExtractorSuffix, DateExtractorPrefix.length)
        if (suffixIdx > 0) {
            const extractorFn = getDateExtractorFn(spec.substring(DateExtractorPrefix.length, suffixIdx))
            if (extractorFn) {
                return {
                    m: extractorFn,
                    remainder: spec.substring(suffixIdx + DateExtractorSuffix.length).trim()
                }
            }
        }
    }
    return undefined
}

export const _unitTests = {
    extractorFnForDate_ddmmyyyy: getDateExtractorFn('dd/mm/yyyy')!,
    extractorFnForDate_mmddyyyy: getDateExtractorFn('mm/dd/yyyy')!,
    getDateExtractorFn: getDateExtractorFn
}
