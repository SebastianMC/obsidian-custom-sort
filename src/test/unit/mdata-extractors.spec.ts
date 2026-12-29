import {
    _unitTests,
    tryParseAsMDataExtractorSpec
} from '../../custom-sort/mdata-extractors'

describe('extractor for date(dd/mm/yyyy)', () => {
    const params = [
        // Positive
        ['03/05/2019', '2019-05-03//'],
        ['103/05/2019', '2019-05-03//'],
        ['103/05/20193232', '2019-05-03//'],
        ['99/99/9999', '9999-99-99//'],
        ['00/00/0000', '0000-00-00//'],
        ['Created at: 03/05/2019', '2019-05-03//'],
        ['03/05/2019 | 22:00', '2019-05-03//'],
        ['Created at: 03/05/2019 | 22:00', '2019-05-03//'],

        // Negative
        ['88-Dec-2012', undefined],
        ['13-JANUARY-2012', undefined],
        ['1 .1', undefined],
        ['', undefined],
        ['abc', undefined],
        ['def-abc', undefined],
        ['3/5/2019', undefined],
    ];
    it.each(params)('>%s< should become %s', (s: string, out: string) => {
        expect(_unitTests.extractorFnForDate_ddmmyyyy(s)).toBe(out)
    })
})

describe('extractor for date(mm/dd/yyyy)', () => {
    const params = [
        // Positive
        ['03/05/2019', '2019-03-05//'],
        ['103/05/2019', '2019-03-05//'],
        ['103/05/20193232', '2019-03-05//'],
        ['99/99/9999', '9999-99-99//'],
        ['00/00/0000', '0000-00-00//'],
        ['Created at: 03/05/2019', '2019-03-05//'],
        ['03/05/2019 | 22:00', '2019-03-05//'],
        ['Created at: 03/05/2019 | 22:00', '2019-03-05//'],

        // Negative
        ['88-Dec-2012', undefined],
        ['13-JANUARY-2012', undefined],
        ['1 .1', undefined],
        ['', undefined],
        ['abc', undefined],
        ['def-abc', undefined],
        ['3/5/2019', undefined],
    ];
    it.each(params)('>%s< should become %s', (s: string, out: string) => {
        expect(_unitTests.extractorFnForDate_mmddyyyy(s)).toBe(out)
    })
})

describe('generic date extractors', () => {
    it.each([
        ['yyyy-mm-dd', 'Created: 2024-03-15 10:00', '2024-03-15//'],
        ['yyyy-mm-dd', '2024-3-15', undefined],
        ['dd.mm.yyyy', '15.03.2024', '2024-03-15//'],
        ['dd.mm.yy', 'on 15.03.24', '2024-03-15//'],
        ['dd.mm.yy', '15.03.2024', undefined],     // four-digits year
        ['dd.mm.yy', '115.03.24', undefined],      // part of a longer sequence of digits
        ['dd.mm.yy', '15.03.2024, 16.03.24', '2024-03-16//'],
        ['dd.mm.yy', '15.03.24 10:00', '2024-03-15//'],
        ['dd-mm-yy', '2024-03-15', undefined],     // would be 24-03-15 otherwise
        ['yy-mm-dd', '24-03-15', '2024-03-15//'],
        ['yy-mm-dd', 'on 24-03-15T10:00', '2024-03-15//'],
        ['yy-mm-dd', '1965-03-15', undefined],     // four-digits year
        ['Mmm dd yy', 'on Mar 15 24', '2024-03-15//'],
        ['Mmm dd yy', 'Mar 15 2024', undefined],   // four-digits year
        ['dd mm yyyy', '15 03 2024', '2024-03-15//'],
        ['dd_mm_yyyy', '15_03_2024', '2024-03-15//'],
        ['Mmm dd yyyy', 'Mar 15 2024', '2024-03-15//'],
        ['Mmm dd yyyy', 'mar 15 2024', '2024-03-15//'],
        ['dd-Mmm-yyyy', '15-Mar-2024', '2024-03-15//'],
        ['dd-Mmm-yyyy', '15-Xyz-2024', undefined],
        ['yymmdd', '240315', '2024-03-15//'],
        ['yymmdd', 'note 240315 v2', '2024-03-15//'],
        ['yymmdd', 'note-240315-v2', '2024-03-15//'],
        ['yymmdd', '991231', '1999-12-31//'],
        ['yymmdd', '20240315', undefined],  // part of a longer sequence of digits
        ['yymmdd', '1240315', undefined],   // part of a longer sequence of digits
        ['yymmdd', '24031', undefined],
        ['yyyymmdd', '20240315', '2024-03-15//'],
        ['yyyymmdd', 'x20240315x', '2024-03-15//'],
        ['yyyymmdd', '202403150', undefined],
        ['ddMmmyy', '15Mar24', '2024-03-15//'],
        ['Mmmddyy', 'Mar1524', '2024-03-15//'],
        ['Mmmddyy', 'xMar1524', undefined],  // part of a longer word
    ])('date(%s) should extract from >%s< the value >%s<', (format: string, s: string, out: string|undefined) => {
        expect(_unitTests.getDateExtractorFn(format)!(s)).toBe(out)
    })
    it.each([
        ['yyyymmdd', 20240315, '2024-03-15//'],
        ['yymmdd', 240315, '2024-03-15//'],
        ['yymmdd', 20240315, undefined],
        ['dd/mm/yyyy', 5, undefined],
        ['dd/mm/yyyy', 0, undefined],
        ['dd/mm/yyyy', true, undefined],
        ['dd/mm/yyyy', ['15/03/2024', '16/03/2024'], '2024-03-15//'],
        ['dd/mm/yyyy', [], undefined],
        ['dd/mm/yyyy', {a: 1}, undefined],
        ['dd/mm/yyyy', null, undefined],
        ['dd/mm/yyyy', undefined, undefined],
    ])('date(%s) should handle the not text value %p', (format: string, value: any, out: string|undefined) => {
        expect(_unitTests.getDateExtractorFn(format)!(value)).toBe(out)
    })
    it('should return the same function for the same date format', () => {
        expect(_unitTests.getDateExtractorFn('dd/mm/yyyy')).toBe(_unitTests.extractorFnForDate_ddmmyyyy)
        expect(_unitTests.getDateExtractorFn('mm/dd/yyyy')).toBe(_unitTests.extractorFnForDate_mmddyyyy)
    })
})

describe('tryParseAsMDataExtractorSpec', () => {
    it.each([
        ['date(dd/mm/yyyy)', ''],
        ['date(dd/mm/yyyy) default(01/01/2000)', 'default(01/01/2000)'],
        ['  date(yymmdd)  xyz', 'xyz'],
        ['date(dd.mm.yy)', ''],
        ['date(Mmm dd yyyy) abc', 'abc'],
    ])('>%s< should be recognized with the remainder >%s<', (s: string, remainder: string) => {
        const result = tryParseAsMDataExtractorSpec(s)
        expect(result?.m).toBeDefined()
        expect(result?.remainder).toBe(remainder)
    })
    it.each([
        'date(mm/dd/YYYY)',
        'date(dd.mm-yyyy)',
        'date(dd-mm)',
        'date(dd-mm-yyyy',
        'date()',
        'Date(dd-mm-yyyy)',
        'datum(dd-mm-yyyy)',
        '',
    ])('>%s< should not be recognized', (s: string) => {
        expect(tryParseAsMDataExtractorSpec(s)).toBeUndefined()
    })
})
