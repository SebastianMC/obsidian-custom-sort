import {
	CompoundDashNumberNormalizerFn,
	CompoundDashRomanNumberNormalizerFn,
	CompoundDotNumberNormalizerFn,
	ConsumedFolderMatchingRegexp,
	consumeFolderByRegexpExpression,
	convertPlainStringToRegex,
	Date_dd_mm_yyyy_NormalizerFn,
	Date_dd_Mmm_yyyy_NormalizerFn,
	Date_mm_dd_yyyy_NormalizerFn,
	Date_Mmm_dd_yyyy_NormalizerFn,
	Date_yyyy_dd_mm_NormalizerFn,
	Date_yyyy_mm_dd_NormalizerFn,
	Date_yyyy_Www_mm_dd_NormalizerFn,
	Date_yyyy_Www_NormalizerFn,
	Date_yyyy_WwwISO_NormalizerFn,
	detectSortingSymbols,
	escapeRegexUnsafeCharacters,
	extractSortingSymbol,
	FolderPathToSortSpecMap,
	hasMoreThanOneSortingSymbol,
	NumberNormalizerFn,
	RegexpUsedAs,
	RomanNumberNormalizerFn,
	SortingSpecProcessor
} from "../../custom-sort/sorting-spec-processor"
import {
	CustomSort,
	CustomSortGroup,
	CustomSortGroupType,
	CustomSortOrder,
	CustomSortSpec,
	IdentityNormalizerFn
} from "../../custom-sort/custom-sort-types";
import {FolderMatchingRegexp, FolderMatchingTreeNode} from "../../custom-sort/folder-matching-rules";
import {_unitTests} from "../../custom-sort/mdata-extractors";

const txtInputExampleA: string = `
order-asc: a-z
/ ...  
/: ...  

target-folder: tricky folder 
/  
/:  

:::: tricky folder 2
/: with-metadata:
 < a-z by-metadata: Some-dedicated-field
with-metadata: Pages 
 > a-z by-metadata: 
/: with-icon:
with-icon: RiClock24
bookmarked:
/:files bookmarked:
/folders bookmarked:

:::: folder of bookmarks
< by-bookmarks-order
/: bookmarked:
 < by-bookmarks-order 
/ Abc
 > by-bookmarks-order

:::: Conceptual model
/: Entities
%

target-folder: /
/: Con...
/
  > advanced modified
/:
  < modified
/: Ref...
/: Att...ch
sort...spec
/:. sortspec.md

target-folder: Sandbox
> modified
/: adfsasda
/ sdsadasdsa
  > a-z
/folders fdsfdsfdsfs
  > created

target-folder: Abcd efgh ijk
> a-z
Plain text spec bla bla bla (matches files and folders)...
/:. files only matching
  > a-z
/ folders only matching
  < a-z
some-file (or folder) 
/:. sort....md
Trailer item

:::: References
:::: Same rules as for References
Recently...
`;
const txtInputExampleAVerbose: string = `
order-asc: a-z
/folders ...  
/:files ...  

target-folder: tricky folder 
/folders  
/:files  

target-folder: tricky folder 2
/:files with-metadata:
 < a-z by-metadata: Some-dedicated-field
% with-metadata: Pages 
 > a-z by-metadata:
/:files with-icon:
/folders:files with-icon: RiClock24 
/folders:files bookmarked:
/:files bookmarked:
/folders bookmarked:

target-folder: folder of bookmarks
order-asc: by-bookmarks-order
/:files bookmarked:
 order-asc: by-bookmarks-order 
/folders Abc
 order-desc: by-bookmarks-order

:::: Conceptual model
/:files Entities
%

target-folder: /
/:files Con...
/folders
  > advanced modified
/:files
  < modified
/:files Ref...
/:files Att...ch
% sort...spec
/:files. sortspec.md

target-folder: Sandbox
> modified
/:files adfsasda
/folders sdsadasdsa
  > a-z
/ fdsfdsfdsfs
  > created

target-folder: Abcd efgh ijk
\> a-z
Plain text spec bla bla bla (matches files and folders)...
/:files. files only matching
  > a-z
/folders folders only matching
  \< a-z
% some-file (or folder) 
/:files. sort....md
% Trailer item

target-folder: References
target-folder: Same rules as for References
% Recently...
`;

const expectedSortSpecsExampleA: { [key: string]: CustomSortSpec } = {
	"mock-folder": {
		defaultSorting: { order: CustomSortOrder.alphabetical, },
		groups: [{
			foldersOnly: true,
			type: CustomSortGroupType.MatchAll
		}, {
			filesOnly: true,
			type: CustomSortGroupType.MatchAll
		}, {
			type: CustomSortGroupType.Outsiders
		}],
		targetFoldersPaths: ['mock-folder'],
		outsidersGroupIdx: 2
	},
	"tricky folder": {
		groups: [{
			foldersOnly: true,
			type: CustomSortGroupType.Outsiders
		}, {
			filesOnly: true,
			type: CustomSortGroupType.Outsiders
		}],
		outsidersFilesGroupIdx: 1,
		outsidersFoldersGroupIdx: 0,
		targetFoldersPaths: ['tricky folder']
	},
	"tricky folder 2": {
		groups: [{
			filesOnly: true,
			type: CustomSortGroupType.HasMetadataField,
			withMetadataFieldName: 'sort-index-value',
			sorting: {
				order: CustomSortOrder.byMetadataFieldAlphabetical,
				byMetadata: 'Some-dedicated-field',
			}
		}, {
			type: CustomSortGroupType.HasMetadataField,
			withMetadataFieldName: 'Pages',
			sorting: { order: CustomSortOrder.byMetadataFieldAlphabeticalReverse },
		}, {
			type: CustomSortGroupType.HasIcon,
			filesOnly: true
		}, {
			type: CustomSortGroupType.HasIcon,
			iconName: 'RiClock24'
		}, {
			type: CustomSortGroupType.BookmarkedOnly
		}, {
			type: CustomSortGroupType.BookmarkedOnly,
			filesOnly: true
		}, {
			type: CustomSortGroupType.BookmarkedOnly,
			foldersOnly: true
		}, {
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 7,
		targetFoldersPaths: [
			'tricky folder 2'
		]
	},
	"folder of bookmarks": {
		defaultSorting: { order: CustomSortOrder.byBookmarkOrder, },
		groups: [
			{
				filesOnly: true,
				sorting: { order: CustomSortOrder.byBookmarkOrder, },
				type: CustomSortGroupType.BookmarkedOnly
			},
			{
				exactText: "Abc",
				foldersOnly: true,
				sorting: { order: CustomSortOrder.byBookmarkOrderReverse, },
				type: CustomSortGroupType.ExactName
			},
			{
				type: CustomSortGroupType.Outsiders
			}
		],
		outsidersGroupIdx: 2,
		targetFoldersPaths: [
			"folder of bookmarks"
		]
	},
	"Conceptual model": {
		groups: [{
			exactText: "Entities",
			filesOnly: true,
			type: CustomSortGroupType.ExactName
		}, {
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 1,
		targetFoldersPaths: ['Conceptual model']
	},
	"/": {
		groups: [{
			exactPrefix: "Con",
			filesOnly: true,
			type: CustomSortGroupType.ExactPrefix
		}, {
			foldersOnly: true,
			sorting: { order: CustomSortOrder.byModifiedTimeReverseAdvanced, },
			type: CustomSortGroupType.Outsiders
		}, {
			filesOnly: true,
			sorting: { order: CustomSortOrder.byModifiedTime, },
			type: CustomSortGroupType.Outsiders
		}, {
			exactPrefix: "Ref",
			filesOnly: true,
			type: CustomSortGroupType.ExactPrefix
		}, {
			exactPrefix: "Att",
			exactSuffix: "ch",
			filesOnly: true,
			type: CustomSortGroupType.ExactHeadAndTail
		}, {
			exactPrefix: "sort",
			exactSuffix: "spec",
			type: CustomSortGroupType.ExactHeadAndTail
		}, {
			exactText: "sortspec.md",
			filesOnly: true,
			matchFilenameWithExt: true,
			type: CustomSortGroupType.ExactName
		}],
		outsidersFilesGroupIdx: 2,
		outsidersFoldersGroupIdx: 1,
		targetFoldersPaths: ['/']
	},
	"Sandbox": {
		defaultSorting: { order: CustomSortOrder.byModifiedTimeReverse, },
		groups: [{
			exactText: "adfsasda",
			filesOnly: true,
			type: CustomSortGroupType.ExactName
		}, {
			exactText: "sdsadasdsa",
			foldersOnly: true,
			sorting: { order: CustomSortOrder.alphabeticalReverse, },
			type: CustomSortGroupType.ExactName
		}, {
			exactText: "fdsfdsfdsfs",
			foldersOnly: true,
			sorting: { order: CustomSortOrder.byCreatedTimeReverse, },
			type: CustomSortGroupType.ExactName
		}, {
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 3,
		targetFoldersPaths: ['Sandbox']
	},
	"Abcd efgh ijk": {
		defaultSorting: { order: CustomSortOrder.alphabeticalReverse, },
		groups: [{
			exactPrefix: "Plain text spec bla bla bla (matches files and folders)",
			type: CustomSortGroupType.ExactPrefix
		}, {
			exactText: "files only matching",
			filesOnly: true,
			sorting: { order: CustomSortOrder.alphabeticalReverse, },
			matchFilenameWithExt: true,
			type: CustomSortGroupType.ExactName
		}, {
			exactText: "folders only matching",
			foldersOnly: true,
			sorting: { order: CustomSortOrder.alphabetical, },
			type: CustomSortGroupType.ExactName
		}, {
			exactText: "some-file (or folder)",
			type: CustomSortGroupType.ExactName
		}, {
			exactPrefix: "sort",
			exactSuffix: ".md",
			filesOnly: true,
			matchFilenameWithExt: true,
			type: CustomSortGroupType.ExactHeadAndTail
		}, {
			exactText: "Trailer item",
			type: CustomSortGroupType.ExactName
		}, {
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 6,
		targetFoldersPaths: ['Abcd efgh ijk']
	},
	"References": {
		groups: [{
			exactPrefix: "Recently",
			type: CustomSortGroupType.ExactPrefix
		}, {
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 1,
		targetFoldersPaths: ['References', 'Same rules as for References']
	},
	"Same rules as for References": {
		groups: [{
			exactPrefix: "Recently",
			type: CustomSortGroupType.ExactPrefix
		}, {
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 1,
		targetFoldersPaths: ['References', 'Same rules as for References']
	}
}

const txtInputExampleSortingSymbols: string = `
/folders Chapter \\.d+ ...  
/:files ...section \\-r+.
% Appendix \\-d+ (attachments)
Plain syntax\\R+ ... works?
And this kind of... \\D+plain syntax???
Here goes ASCII word \\a+
\\A+. is for any modern language word
\\[dd-Mmm-yyyy] for the specific date format of 12-Apr-2024
\\[Mmm-dd-yyyy] for the specific date format of Apr-01-2024
\\[yyyy-Www (mm-dd)] Week number ignored
Week number interpreted in ISO standard \\[yyyy-WwwISO]
Week number interpreted in U.S. standard \\[yyyy-Www]
\\[yyyy-mm-dd] plain spec 1
\\[yyyy-dd-mm] plain spec 2
\\[dd-mm-yyyy] plain spec 3
\\[mm-dd-yyyy] plain spec 4
`

const expectedSortSpecsExampleSortingSymbols: { [key: string]: CustomSortSpec } = {
	"mock-folder": {
		groups: [{
			foldersOnly: true,
			type: CustomSortGroupType.ExactPrefix,
			regexPrefix: {
				regex: /^Chapter  *(\d+(?:\.\d+)*) /i,
				normalizerFn: CompoundDotNumberNormalizerFn
			}
		}, {
			filesOnly: true,
			type: CustomSortGroupType.ExactSuffix,
			regexSuffix: {
				regex: /section  *([MDCLXVI]+(?:-[MDCLXVI]+)*)\.$/i,
				normalizerFn: CompoundDashRomanNumberNormalizerFn
			}
		}, {
			type: CustomSortGroupType.ExactName,
			regexPrefix: {
				regex: /^Appendix  *(\d+(?:-\d+)*) \(attachments\)$/i,
				normalizerFn: CompoundDashNumberNormalizerFn
			}
		}, {
			type: CustomSortGroupType.ExactHeadAndTail,
			exactSuffix: ' works?',
			regexPrefix: {
				regex: /^Plain syntax *([MDCLXVI]+) /i,
				normalizerFn: RomanNumberNormalizerFn
			}
		}, {
			type: CustomSortGroupType.ExactHeadAndTail,
			exactPrefix: 'And this kind of',
			regexSuffix: {
				regex: /  *(\d+)plain syntax\?\?\?$/i,
				normalizerFn: NumberNormalizerFn
			}
		}, {
			type: CustomSortGroupType.ExactName,
			regexPrefix: {
				regex: /^Here goes ASCII word ([a-zA-Z]+)$/i,
				normalizerFn: IdentityNormalizerFn
			}
		}, {
			type: CustomSortGroupType.ExactName,
			regexPrefix: {
				regex: /^(\p{Letter}+)\. is for any modern language word$/iu,
				normalizerFn: IdentityNormalizerFn
			}
		}, {
			type: CustomSortGroupType.ExactName,
			regexPrefix: {
				regex: /^ *([0-3]*[0-9]-(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-\d{4}) for the specific date format of 12\-Apr\-2024$/i,
				normalizerFn: Date_dd_Mmm_yyyy_NormalizerFn
			}
		}, {
			type: CustomSortGroupType.ExactName,
			regexPrefix: {
				regex: /^ *((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-[0-3]*[0-9]-\d{4}) for the specific date format of Apr\-01\-2024$/i,
				normalizerFn: Date_Mmm_dd_yyyy_NormalizerFn
			}
		}, {
			type: CustomSortGroupType.ExactName,
			regexPrefix: {
				regex: /^ *(\d{4}-W[0-5]*[0-9] \([0-3]*[0-9]-[0-3]*[0-9]\)) Week number ignored$/i,
				normalizerFn: Date_yyyy_Www_mm_dd_NormalizerFn
			}
		}, {
			type: CustomSortGroupType.ExactName,
			regexPrefix: {
				regex: /^Week number interpreted in ISO standard  *(\d{4}-W[0-5]*[0-9][-+]?)$/i,
				normalizerFn: Date_yyyy_WwwISO_NormalizerFn
			}
		}, {
			type: CustomSortGroupType.ExactName,
			regexPrefix: {
				regex: /^Week number interpreted in U\.S\. standard  *(\d{4}-W[0-5]*[0-9][-+]?)$/i,
				normalizerFn: Date_yyyy_Www_NormalizerFn
			}
		}, {
			type: CustomSortGroupType.ExactName,
			regexPrefix: {
				regex: /^ *(\d{4}-[0-3]*[0-9]-[0-3]*[0-9]) plain spec 1$/i,
				normalizerFn: Date_yyyy_mm_dd_NormalizerFn
			}
		}, {
			type: CustomSortGroupType.ExactName,
			regexPrefix: {
				regex: /^ *(\d{4}-[0-3]*[0-9]-[0-3]*[0-9]) plain spec 2$/i,
				normalizerFn: Date_yyyy_dd_mm_NormalizerFn
			}
		}, {
			type: CustomSortGroupType.ExactName,
			regexPrefix: {
				regex: /^ *([0-3]*[0-9]-[0-3]*[0-9]-\d{4}) plain spec 3$/i,
				normalizerFn: Date_dd_mm_yyyy_NormalizerFn
			}
		}, {
			type: CustomSortGroupType.ExactName,
			regexPrefix: {
				regex: /^ *([0-3]*[0-9]-[0-3]*[0-9]-\d{4}) plain spec 4$/i,
				normalizerFn: Date_mm_dd_yyyy_NormalizerFn
			}
		}, {
			type: CustomSortGroupType.Outsiders
		}],
		targetFoldersPaths: ['mock-folder'],
		outsidersGroupIdx: 16
	}
}

// Tricky elements captured:
// - Order a-z. for by metadata is transformed to a-z (there is no notion of 'file extension' in metadata values)

const txtInputExampleMDataExtractors1: string = `
< a-z by-metadata: created-by using-extractor: date(dd/mm/yyyy)
/folders Chapter...
  > a-z by-metadata: updated-on using-extractor: date(mm/dd/yyyy)
`

const txtInputExampleMDataExtractors2: string = `
< a-z. by-metadata: created by using-extractor: date(mm/dd/yyyy), < true a-z. by-metadata: using-extractor: date(dd/mm/yyyy)
/folders ...Chapter
  > a-z. by-metadata: updated-on using-extractor: date(dd/mm/yyyy), > true a-z by-metadata: md2 using-extractor: date(mm/dd/yyyy) 
`

const expectedSortSpecsExampleMDataExtractors1: { [key: string]: CustomSortSpec } = {
	"mock-folder": {
		defaultSorting: {
			order: CustomSortOrder.byMetadataFieldAlphabetical,
			byMetadata: 'created-by',
			metadataValueExtractor: _unitTests.extractorFnForDate_ddmmyyyy
		},
		groups: [{
			foldersOnly: true,
			type: CustomSortGroupType.ExactPrefix,
			exactPrefix: 'Chapter',
			sorting: {
				order: CustomSortOrder.byMetadataFieldAlphabeticalReverse,
				byMetadata: 'updated-on',
				metadataValueExtractor: _unitTests.extractorFnForDate_mmddyyyy
			}
		}, {
			type: CustomSortGroupType.Outsiders
		}],
		targetFoldersPaths: ['mock-folder'],
		outsidersGroupIdx: 1
	}
}

const expectedSortSpecsExampleMDataExtractors2: { [key: string]: CustomSortSpec } = {
	"mock-folder": {
		defaultSorting: {
			order: CustomSortOrder.byMetadataFieldAlphabetical,
			byMetadata: 'created by',
			metadataValueExtractor: _unitTests.extractorFnForDate_mmddyyyy
		},
		defaultSecondarySorting: {
			order: CustomSortOrder.byMetadataFieldTrueAlphabetical,
			byMetadata: '',
			metadataValueExtractor: _unitTests.extractorFnForDate_ddmmyyyy
		},
		groups: [{
			foldersOnly: true,
			type: CustomSortGroupType.ExactSuffix,
			exactSuffix: 'Chapter',
			sorting: {
				order: CustomSortOrder.byMetadataFieldAlphabeticalReverse,
				byMetadata: 'updated-on',
				metadataValueExtractor: _unitTests.extractorFnForDate_ddmmyyyy
			},
			secondarySorting: {
				order: CustomSortOrder.byMetadataFieldTrueAlphabeticalReverse,
				byMetadata: 'md2',
				metadataValueExtractor: _unitTests.extractorFnForDate_mmddyyyy
			}
		}, {
			type: CustomSortGroupType.Outsiders
		}],
		targetFoldersPaths: ['mock-folder'],
		outsidersGroupIdx: 1
	}
}

describe('SortingSpecProcessor', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should generate correct SortSpecs (complex example A)', () => {
		const inputTxtArr: Array<string> = txtInputExampleA.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecsExampleA)
	})
	it('should generate correct SortSpecs (complex example A verbose)', () => {
		const inputTxtArr: Array<string> = txtInputExampleAVerbose.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecsExampleA)
	})
	it('should generate correct SortSpecs (example with sorting symbols)', () => {
		const inputTxtArr: Array<string> = txtInputExampleSortingSymbols.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecsExampleSortingSymbols)
	})
	it('should generate correct SortSpecs (example with mdata extractors)', () => {
		const inputTxtArr: Array<string> = txtInputExampleMDataExtractors1.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecsExampleMDataExtractors1)
	})
	it('should generate correct SortSpecs (example with mdata extractors, advanced)', () => {
		const inputTxtArr: Array<string> = txtInputExampleMDataExtractors2.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecsExampleMDataExtractors2)
	})
})

const txtInputNotDuplicatedSortSpec: string = `
target-folder: AAA
> A-Z
target-folder: BBB
% Whatever ...
`

const expectedSortSpecsNotDuplicatedSortSpec: { [key: string]: CustomSortSpec } = {
	"AAA": {
		defaultSorting: { order: CustomSortOrder.alphabeticalReverse, },
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['AAA']
	},
	"BBB": {
		groups: [{
			exactPrefix: "Whatever ",
			type: CustomSortGroupType.ExactPrefix
		}, {
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 1,
		targetFoldersPaths: ['BBB']
	}
}

describe('SortingSpecProcessor', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should not duplicate spec if former target-folder had some attribute specified', () => {
		const inputTxtArr: Array<string> = txtInputNotDuplicatedSortSpec.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecsNotDuplicatedSortSpec)
	})
})

const txtInputStandardObsidianSortAttr: string = `
target-folder: AAA
sorting: standard
/ Some folder
 < standard
`

const expectedSortSpecForObsidianStandardSorting: { [key: string]: CustomSortSpec } = {
	"AAA": {
		defaultSorting: { order: CustomSortOrder.standardObsidian, },
		groups: [{
			exactText: 'Some folder',
			foldersOnly: true,
			sorting: { order: CustomSortOrder.standardObsidian, },
			type: CustomSortGroupType.ExactName
		}, {
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 1,
		targetFoldersPaths: ['AAA']
	}
}

describe('SortingSpecProcessor', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should recognize the standard Obsidian sorting attribute for a folder', () => {
		const inputTxtArr: Array<string> = txtInputStandardObsidianSortAttr.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForObsidianStandardSorting)
	})
})

const txtInputFilesOrFoldersPreferred: string = `
target-folder: AAA
< a-z, files-first
subitems1...
  > folders-first, true a-z.
subitems2...
  < created, folders-first
`

const expectedSortSpecForFilesOrFoldersPreferred: { [key: string]: CustomSortSpec } = {
	"AAA": {
		defaultSorting: { order: CustomSortOrder.alphabetical, },
		defaultSecondarySorting: { order: CustomSortOrder.fileFirst, },
		groups: [{
			exactPrefix: 'subitems1',
			sorting: { order: CustomSortOrder.folderFirst, },
			secondarySorting: { order: CustomSortOrder.trueAlphabeticalWithFileExt, },
			type: CustomSortGroupType.ExactPrefix
		},{
			exactPrefix: 'subitems2',
			sorting: { order: CustomSortOrder.byCreatedTime, },
			secondarySorting: { order: CustomSortOrder.folderFirst, },
			type: CustomSortGroupType.ExactPrefix
		}, {
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 2,
		targetFoldersPaths: ['AAA']
	}
}

describe('SortingSpecProcessor', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should recognize the files / folders preferred as a primary and secondary orders', () => {
		const inputTxtArr: Array<string> = txtInputFilesOrFoldersPreferred.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForFilesOrFoldersPreferred)
	})
})

const txtInputThreeDotsCases: string = `
target-folder: AAA
...
....
         // Only in the below scenario the / is treated as empty-separator and swallowed
./...    
         // Below tricky and not obvious cases
../...
.../..
../...S
S.../..
S../...S
`

const expectedSortSpecForThreeDotsCases: { [key: string]: CustomSortSpec } = {
	"AAA": {
		groups: [{
			type: CustomSortGroupType.MatchAll
		},{
			exactSuffix: '.',
			type: CustomSortGroupType.ExactSuffix
		},{
			exactPrefix: '.',
			type: CustomSortGroupType.ExactPrefix
		},{
			exactPrefix: '..',
			type: CustomSortGroupType.ExactPrefix
		},{
			exactSuffix: '/..',
			type: CustomSortGroupType.ExactSuffix
		},{
			exactPrefix: '..',
			exactSuffix: 'S',
			type: CustomSortGroupType.ExactHeadAndTail
		},{
			exactPrefix: 'S',
			exactSuffix: '/..',
			type: CustomSortGroupType.ExactHeadAndTail
		},{
			exactPrefix: 'S..',
			exactSuffix: 'S',
			type: CustomSortGroupType.ExactHeadAndTail
		},{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 8,
		targetFoldersPaths: ['AAA']
	}
}

describe('SortingSpecProcessor', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should correctly handle some of three-dots scenarios', () => {
		const inputTxtArr: Array<string> = txtInputThreeDotsCases.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForThreeDotsCases)
	})
})

const txtInputTrueAlphabeticalSortAttr: string = `
target-folder: True Alpha
< true a-z
target-folder: True Alpha Rev
> true a-z
target-folder: True Alpha withExt
< true a-z.
target-folder: True Alpha Rev withExt
> true a-z.
target-folder: by-meta True Alpha
< true a-z by-metadata:
target-folder: by-meta True Alpha Rev
> true a-z by-metadata: Some-attr
`

const expectedSortSpecForTrueAlphabeticalSorting: { [key: string]: CustomSortSpec } = {
	"True Alpha": {
		defaultSorting: { order: CustomSortOrder.trueAlphabetical, },
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['True Alpha']
	},
	"True Alpha Rev": {
		defaultSorting: { order: CustomSortOrder.trueAlphabeticalReverse, },
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['True Alpha Rev']
	},
	"True Alpha withExt": {
		defaultSorting: { order: CustomSortOrder.trueAlphabeticalWithFileExt, },
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['True Alpha withExt']
	},
	"True Alpha Rev withExt": {
		defaultSorting: { order: CustomSortOrder.trueAlphabeticalReverseWithFileExt, },
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['True Alpha Rev withExt']
	},
	"by-meta True Alpha": {
		defaultSorting: { order: CustomSortOrder.byMetadataFieldTrueAlphabetical, },
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['by-meta True Alpha']
	},
	"by-meta True Alpha Rev": {
		defaultSorting: {
			order: CustomSortOrder.byMetadataFieldTrueAlphabeticalReverse,
			byMetadata: 'Some-attr'
		},
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['by-meta True Alpha Rev']
	}
}

describe('SortingSpecProcessor', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should recognize the true alphabetical (and reverse) sorting attribute for a folder', () => {
		const inputTxtArr: Array<string> = txtInputTrueAlphabeticalSortAttr.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForTrueAlphabeticalSorting)
	})
})


const txtInputExoticExperimentalSortAttr: string = `
target-folder: VS Code unicode lexicographic
%
  > unicode-charcode
< vsc-unicode
target-folder: VS Code unicode lexicographic reverse
%
  < unicode-charcode
> vsc-unicode
`

const expectedSortSpecForExoticExperimentalSorting: { [key: string]: CustomSortSpec } = {
	"VS Code unicode lexicographic": {
		defaultSorting: { order: CustomSortOrder.vscUnicode, },
		groups: [{
			type: CustomSortGroupType.Outsiders,
			sorting: { order: CustomSortOrder.vscUnicodeReverse },
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['VS Code unicode lexicographic']
	},
	"VS Code unicode lexicographic reverse": {
		defaultSorting: { order: CustomSortOrder.vscUnicodeReverse, },
		groups: [{
			type: CustomSortGroupType.Outsiders,
			sorting: { order: CustomSortOrder.vscUnicode },
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['VS Code unicode lexicographic reverse']
	}
}

describe('SortingSpecProcessor', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should recognize the exotic experimental sorting attribute for a folder', () => {
		const inputTxtArr: Array<string> = txtInputExoticExperimentalSortAttr.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForExoticExperimentalSorting)
	})
})

const txtInputVscUnicodeNaturalSortAttr: string = `
target-folder: VS Code unicode natural
%
  > unicode-charcode-natural
< vsc-unicode-natural
target-folder: VS Code unicode natural reverse
%
  < unicode-charcode-natural
> vsc-unicode-natural
`

const expectedSortSpecForVscUnicodeNaturalSorting: { [key: string]: CustomSortSpec } = {
	"VS Code unicode natural": {
		defaultSorting: { order: CustomSortOrder.vscUnicodeNatural, },
		groups: [{
			type: CustomSortGroupType.Outsiders,
			sorting: { order: CustomSortOrder.vscUnicodeNaturalReverse },
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['VS Code unicode natural']
	},
	"VS Code unicode natural reverse": {
		defaultSorting: { order: CustomSortOrder.vscUnicodeNaturalReverse, },
		groups: [{
			type: CustomSortGroupType.Outsiders,
			sorting: { order: CustomSortOrder.vscUnicodeNatural },
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['VS Code unicode natural reverse']
	}
}

describe('SortingSpecProcessor', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should recognize the vsc-unicode-natural sorting attribute for a folder', () => {
		const inputTxtArr: Array<string> = txtInputVscUnicodeNaturalSortAttr.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForVscUnicodeNaturalSorting)
	})
})

const txtInputSimplistic1: string = `
target-folder: /*
/:files
/folders
`

const expectedSortSpecForSimplistic1: { [key: string]: CustomSortSpec } = {
	"/": {
		groups: [{
			filesOnly: true,
			type: CustomSortGroupType.Outsiders
		}, {
			foldersOnly: true,
			type: CustomSortGroupType.Outsiders
		}],
		outsidersFilesGroupIdx: 0,
		outsidersFoldersGroupIdx: 1,
		targetFoldersPaths: ['/*']
	}
}

const expectedWildcardMatchingTreeForSimplistic1 = {
	"matchAll": {
		groups: [{
			filesOnly: true,
			type: CustomSortGroupType.Outsiders
		}, {
			foldersOnly: true,
			type: CustomSortGroupType.Outsiders
		}],
		outsidersFilesGroupIdx: 0,
		outsidersFoldersGroupIdx: 1,
		targetFoldersPaths: ['/*']
	},
	"subtree": {}
}

const txtInputSimplistic2: string = `
target-folder: /
/:files
/folders
`

const expectedSortSpecForSimplistic2: { [key: string]: CustomSortSpec } = {
	"/": {
		groups: [{
			filesOnly: true,
			type: CustomSortGroupType.Outsiders
		}, {
			foldersOnly: true,
			type: CustomSortGroupType.Outsiders
		}],
		outsidersFilesGroupIdx: 0,
		outsidersFoldersGroupIdx: 1,
		targetFoldersPaths: ['/']
	}
}

describe('SortingSpecProcessor', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should recognize the simplistic sorting spec to put files first (wildcard /* rule)', () => {
		const inputTxtArr: Array<string> = txtInputSimplistic1.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForSimplistic1)
		expect(result?.sortSpecByWildcard?.tree).toEqual(expectedWildcardMatchingTreeForSimplistic1)
	})
	it('should recognize the simplistic sorting spec to put files first (direct / rule)', () => {
		const inputTxtArr: Array<string> = txtInputSimplistic2.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForSimplistic2)
		expect(result?.sortSpecByWildcard).toBeUndefined()
	})
})

const txtInputItemsToHideWithDupsSortSpec: string = `
target-folder: AAA
/--hide: SomeFileToHide.md
--% SomeFileToHide.md
--% SomeFolderToHide
/--hide: SomeFolderToHide
--% HideItRegardlessFileOrFolder
`

const expectedHiddenItemsSortSpec: { [key: string]: CustomSortSpec } = {
	"AAA": {
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		itemsToHide: new Set(['SomeFileToHide.md', 'SomeFolderToHide', 'HideItRegardlessFileOrFolder']),
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['AAA']
	}
}

describe('SortingSpecProcessor bonus experimental feature', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should correctly parse list of items to hide', () => {
		const inputTxtArr: Array<string> = txtInputItemsToHideWithDupsSortSpec.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		// REMARK: be careful with examining Set object
		expect(result?.sortSpecByPath).toEqual(expectedHiddenItemsSortSpec)
	})
})

const txtInputItemsReadmeExample1Spec: string = `
// Less verbose versions of the spec,
// I know that at root level there will only folders matching
// the below names, so I can skip the /folders prefix
// I know there are no other root level folders and files
// so no need to specify order for them
target-folder: /
Projects
Areas
Responsibilities
Archive
/--hide: sortspec.md
`

const expectedReadmeExample1SortSpec: { [key: string]: CustomSortSpec } = {
	"/": {
		groups: [{
			exactText: 'Projects',
			type: CustomSortGroupType.ExactName
		}, {
			exactText: 'Areas',
			type: CustomSortGroupType.ExactName
		}, {
			exactText: 'Responsibilities',
			type: CustomSortGroupType.ExactName
		}, {
			exactText: 'Archive',
			type: CustomSortGroupType.ExactName
		}, {
			type: CustomSortGroupType.Outsiders
		}],
		itemsToHide: new Set(['sortspec.md']),
		outsidersGroupIdx: 4,
		targetFoldersPaths: ['/']
	}
}

describe('SortingSpecProcessor - README.md examples', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should correctly parse example 1', () => {
		const inputTxtArr: Array<string> = txtInputItemsReadmeExample1Spec.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		// REMARK: be careful with examining Set object
		expect(result?.sortSpecByPath).toEqual(expectedReadmeExample1SortSpec)
	})
})

const txtInputEmptySpecOnlyTargetFolder: string = `
target-folder: BBB
`

const expectedSortSpecsOnlyTargetFolder: { [key: string]: CustomSortSpec } = {
	"BBB": {
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['BBB']
	}
}

const txtInputTargetFolderAsDot: string = `
  // Let me introduce a comment here ;-) to ensure it is ignored
target-folder: .
target-folder: CCC
target-folder: ./sub
target-folder: ./*
target-folder: ./...
//target-folder: ./.../
  // This comment should be ignored as well
`

const expectedSortSpecToBeMultiplied = {
	groups: [{
		type: CustomSortGroupType.Outsiders
	}],
	outsidersGroupIdx: 0,
	targetFoldersPaths: ['mock-folder', 'CCC', 'mock-folder/sub', "mock-folder/*", "mock-folder/..."]
}

const expectedSortSpecsTargetFolderAsDot: { [key: string]: CustomSortSpec } = {
	'mock-folder': expectedSortSpecToBeMultiplied,
	'CCC': expectedSortSpecToBeMultiplied,
	'mock-folder/sub': expectedSortSpecToBeMultiplied
}

describe('SortingSpecProcessor edge case', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should recognize empty spec containing only target folder', () => {
		const inputTxtArr: Array<string> = txtInputEmptySpecOnlyTargetFolder.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecsOnlyTargetFolder)
	})
	it('should recognize and correctly replace dot as the target folder', () => {
		const inputTxtArr: Array<string> = txtInputTargetFolderAsDot.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecsTargetFolderAsDot)
		expect(result?.sortSpecByWildcard).not.toBeNull()
	})
})

const txtInputTargetFolderByName: string = `
target-folder: name: TheName
< a-z
`

const txtInputTargetFolderWithRegex: string = `
> advanced modified
target-folder: name: TheName
< a-z
target-folder: regexp: r1
target-folder: regexp: /!!: r2*
target-folder: regexp: for-name: r3.{2-3}$
target-folder: regexp: for-name: /!: r4\\d
target-folder: regexp: for-name: /!!: ^r5[^[]+
target-folder: regexp: for-name: /!!!: ^r6/+$
target-folder: regexp: debug: r7 +
target-folder: regexp: for-name: debug: r8 (aa|bb|cc)
target-folder: regexp: for-name: /!!!: debug: r9 [abc]+
target-folder: regexp: /!: debug: ^r10 /[^/]/.+$
`

const expectedSortSpecTargetFolderRegexAndName1 = {
	defaultSorting: { order: CustomSortOrder.byModifiedTimeReverseAdvanced, },
	groups: [{
		type: CustomSortGroupType.Outsiders
	}],
	outsidersGroupIdx: 0,
	targetFoldersPaths: ['mock-folder']
}

const expectedSortSpecTargetFolderByName = {
	defaultSorting: { order: CustomSortOrder.alphabetical, },
	groups: [{
		type: CustomSortGroupType.Outsiders
	}],
	outsidersGroupIdx: 0,
	targetFoldersPaths: ['name: TheName']
}

const expectedSortSpecsTargetFolderByPathInRegexTestCase: { [key: string]: CustomSortSpec } = {
	'mock-folder': expectedSortSpecTargetFolderRegexAndName1
}

const expectedSortSpecsTargetFolderByName: { [key: string]: CustomSortSpec } = {
	'TheName': expectedSortSpecTargetFolderByName
}

const expectedSortSpecForRegexpTextCase = {
	groups: [{
		type: CustomSortGroupType.Outsiders
	}],
	outsidersGroupIdx: 0,
	targetFoldersPaths: [
		"regexp: r1",
		"regexp: /!!: r2*",
		"regexp: for-name: r3.{2-3}$",
		"regexp: for-name: /!: r4\\d",
		"regexp: for-name: /!!: ^r5[^[]+",
		"regexp: for-name: /!!!: ^r6/+$",
		"regexp: debug: r7 +",
		"regexp: for-name: debug: r8 (aa|bb|cc)",
		"regexp: for-name: /!!!: debug: r9 [abc]+",
		"regexp: /!: debug: ^r10 /[^/]/.+$"
	]
}

const expectedTargetFolderRegexpArr: Array<FolderMatchingRegexp<CustomSortSpec>> = [
	{
		regexp: /r9 [abc]+/,
		againstName: true,
		priority: 3,
		logMatches: true,
		sortingSpec: expectedSortSpecForRegexpTextCase
	},
	{
		regexp: /^r6\/+$/,
		againstName: true,
		priority: 3,
		logMatches: false,
		sortingSpec: expectedSortSpecForRegexpTextCase
	},
	{
		regexp: /^r5[^[]+/,
		againstName: true,
		priority: 2,
		logMatches: false,
		sortingSpec: expectedSortSpecForRegexpTextCase
	},
	{
		regexp: /r2*/,
		againstName: false,
		priority: 2,
		logMatches: false,
		sortingSpec: expectedSortSpecForRegexpTextCase
	},
	{
		regexp: /^r10 \/[^/]\/.+$/,
		againstName: false,
		priority: 1,
		logMatches: true,
		sortingSpec: expectedSortSpecForRegexpTextCase
	},
	{
		regexp: /r4\d/,
		againstName: true,
		priority: 1,
		logMatches: false,
		sortingSpec: expectedSortSpecForRegexpTextCase
	},
	{
		regexp: /r8 (aa|bb|cc)/,
		againstName: true,
		priority: 0,
		logMatches: true,
		sortingSpec: expectedSortSpecForRegexpTextCase
	},
	{
		regexp: /r7 +/,
		againstName: false,
		priority: 0,
		logMatches: true,
		sortingSpec: expectedSortSpecForRegexpTextCase
	},
	{
		regexp: /r3.{2-3}$/,
		againstName: true,
		priority: 0,
		logMatches: false,
		sortingSpec: expectedSortSpecForRegexpTextCase
	},
	{
		regexp: /r1/,
		againstName: false,
		priority: 0,
		logMatches: false,
		sortingSpec: expectedSortSpecForRegexpTextCase
	}
]

describe('SortingSpecProcessor target-folder by name and regex', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should correctly handle the by-name only target-folder', () => {
		const inputTxtArr: Array<string> = txtInputTargetFolderByName.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toBeUndefined()
		expect(result?.sortSpecByName).toEqual(expectedSortSpecsTargetFolderByName)
		expect(result?.sortSpecByWildcard).not.toBeNull()
	})
	it('should recognize and correctly parse target folder by name with and w/o regexp variants', () => {
		const inputTxtArr: Array<string> = txtInputTargetFolderWithRegex.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecsTargetFolderByPathInRegexTestCase)
		expect(result?.sortSpecByName).toEqual(expectedSortSpecsTargetFolderByName)
		expect(result?.sortSpecByWildcard?.tree).toEqual({subtree: {}})
		expect(result?.sortSpecByWildcard?.regexps).toEqual(expectedTargetFolderRegexpArr)
	})
})

const NOPRIO = 0
const PRIO1 = 1
const PRIO2 = 2
const PRIO3 = 3

const consumedTargetFolderRegexp: Array<ConsumedFolderMatchingRegexp> = [
	{
		regexp: /r4\d/,
		againstName: true,
		priority: undefined,
		log: true
	},	{
		regexp: /r4\d/,
		againstName: true,
		priority: PRIO1,
		log: true
	},	{
		regexp: /r4\d/,
		againstName: true,
		priority: PRIO2,
		log: true
	},	{
		regexp: /r4\d/,
		againstName: true,
		priority: PRIO3,
		log: true
	},
]

describe( 'consumeFolderByRegexpExpression', () => {
	// and accept priority in any order
	//    the last one is in effect
	// and accept multiple
	it.each([
			// Plain cases
		['for-name: /!: debug: r4\\d', PRIO1],
		['for-name: /!: debug: r4\\d', PRIO1],
		['/!!: for-name: debug: r4\\d', PRIO2],
		['/!: debug: for-name: r4\\d', PRIO1],
		['debug: for-name: /!!!: r4\\d', PRIO3],
		['debug: /!: for-name: r4\\d', PRIO1],
			// Cases with duplication of same
		['for-name: for-name: /!: debug: r4\\d', PRIO1],
		['for-name: /!: /!: debug: debug: r4\\d', PRIO1],
		['/!!: for-name: /!!: debug: r4\\d', PRIO2],
		['/!: debug: debug: for-name: r4\\d', PRIO1],
		['debug: for-name: /!!!:/!!!: r4\\d', PRIO3],
		['debug: /!: for-name: /!: r4\\d', PRIO1],
			// Cases with duplication of different priority
		['debug: /!!!: for-name: /!: r4\\d', PRIO1],
		['debug: /!: for-name: /!!: r4\\d', PRIO2],
		['debug: /!: for-name: /!!: /!!!: /!: /!!!: r4\\d', PRIO3],
	])('should recognize all modifiers in >%s< of priority %s', (regexpExpr: string, prio: number) => {
		const result: ConsumedFolderMatchingRegexp = consumeFolderByRegexpExpression(regexpExpr)
		expect(result).toEqual(consumedTargetFolderRegexp[prio])
	})
})

const txtInputPriorityGroups1: string = `
target-folder: /
/:files
/folders
/! /:files Fi...
/!! /folders Fo...
/!!! ...def!
Plain text
/! % Anything
`

const txtInputPriorityGroups2: string = `
target-folder: /
/! /:files Fi...
/!! /folders Fo...
/!!! ...def!
/! Anything
`

const expectedSortSpecForPriorityGroups1: { [key: string]: CustomSortSpec } = {
	"/": {
		groups: [{
			filesOnly: true,
			type: CustomSortGroupType.Outsiders
		}, {
			foldersOnly: true,
			type: CustomSortGroupType.Outsiders
		}, {
			exactPrefix: "Fi",
			filesOnly: true,
			priority: 1,
			type: CustomSortGroupType.ExactPrefix
		}, {
			exactPrefix: "Fo",
			foldersOnly: true,
			priority: 2,
			type: CustomSortGroupType.ExactPrefix
		}, {
			exactSuffix: "def!",
			priority: 3,
			type: CustomSortGroupType.ExactSuffix
		}, {
			exactText: "Plain text",
			type: CustomSortGroupType.ExactName
		},{
			exactText: "Anything",
			priority: 1,
			type: CustomSortGroupType.ExactName
		}],
		outsidersFilesGroupIdx: 0,
		outsidersFoldersGroupIdx: 1,
		targetFoldersPaths: ['/'],
		priorityOrder: [4,3,2,6,5]
	}
}

const expectedSortSpecForPriorityGroups2: { [key: string]: CustomSortSpec } = {
	"/": {
		groups: [{
			exactPrefix: "Fi",
			filesOnly: true,
			priority: 1,
			type: CustomSortGroupType.ExactPrefix
		}, {
			exactPrefix: "Fo",
			foldersOnly: true,
			priority: 2,
			type: CustomSortGroupType.ExactPrefix
		}, {
			exactSuffix: "def!",
			priority: 3,
			type: CustomSortGroupType.ExactSuffix
		}, {
			exactText: "Anything",
			priority: 1,
			type: CustomSortGroupType.ExactName
		}, {
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 4,
		targetFoldersPaths: ['/'],
		priorityOrder: [2,1,0,3]
	}
}

const expectedSortSpecForPriorityAndCombineGroups: { [key: string]: CustomSortSpec } = {
	"/": {
		groups: [{
			combineWithIdx: 0,
			exactPrefix: "Fi",
			filesOnly: true,
			priority: 1,
			type: CustomSortGroupType.ExactPrefix
		}, {
			combineWithIdx: 0,
			exactPrefix: "Fo",
			foldersOnly: true,
			priority: 2,
			type: CustomSortGroupType.ExactPrefix
		}, {
			exactSuffix: "def!",
			priority: 3,
			type: CustomSortGroupType.ExactSuffix
		}, {
			exactText: "Anything",
			priority: 1,
			type: CustomSortGroupType.ExactName
		}, {
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 4,
		targetFoldersPaths: ['/'],
		priorityOrder: [2,1,0,3]
	}
}

describe('SortingSpecProcessor', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should recognize the sorting groups with priority example 1', () => {
		const inputTxtArr: Array<string> = txtInputPriorityGroups1.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForPriorityGroups1)
		expect(result?.sortSpecByWildcard).toBeUndefined()
	})
	it('should recognize the sorting groups with priority example 2', () => {
		const inputTxtArr: Array<string> = txtInputPriorityGroups2.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForPriorityGroups2)
		expect(result?.sortSpecByWildcard).toBeUndefined()
	})
	it('should recognize the combine and priority prefixes in any order example 1', () => {
		const inputTxtArr: Array<string> = `
			target-folder: /
			/! /+ /:files Fi...
			/!! /+ /folders Fo...
			/!!! ...def!
			/! Anything
			`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForPriorityAndCombineGroups)
		expect(result?.sortSpecByWildcard).toBeUndefined()
	})
	it('should recognize the combine and priority prefixes in any order example 2', () => {
		const inputTxtArr: Array<string> = `
			target-folder: /
			/+ /! /:files Fi...
			/+ /!! /folders Fo...
			/!!! ...def!
			/! Anything
			`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForPriorityAndCombineGroups)
		expect(result?.sortSpecByWildcard).toBeUndefined()
	})
	it('should accept the combine operator in single line only', () => {
		const inputTxtArr: Array<string> = `
			target-folder: /
			/+ /:files Fi...
			/folders Fo...
			`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual({
			"/": {
				groups: [{
					combineWithIdx: 0,
					exactPrefix: "Fi",
					filesOnly: true,
					type: CustomSortGroupType.ExactPrefix
				}, {
					exactPrefix: "Fo",
					foldersOnly: true,
					type: CustomSortGroupType.ExactPrefix
				}, {
					type: CustomSortGroupType.Outsiders
				}],
				outsidersGroupIdx: 2,
				targetFoldersPaths: ['/']
			}
		})
		expect(result?.sortSpecByWildcard).toBeUndefined()
	})
	it('should correctly parse combine operator, apply explicit sorting to combined groups', () => {
		const inputTxtArr: Array<string> = `
			target-folder: /
			Nothing
			 > a-z
			/+ /:files Fi...
			/+ /folders Fo...
			... Separator
			/+ Abc...
			/+ ...Def
			/+ ...
			 > modified
			Unreachable line
			`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual({
			"/": {
				groups: [{
					exactText: "Nothing",
					sorting: { order: CustomSortOrder.alphabeticalReverse, },
					type: CustomSortGroupType.ExactName
				}, {
					combineWithIdx: 1,
					exactPrefix: "Fi",
					filesOnly: true,
					type: CustomSortGroupType.ExactPrefix
				}, {
					combineWithIdx: 1,
					exactPrefix: "Fo",
					foldersOnly: true,
					type: CustomSortGroupType.ExactPrefix
				}, {
					exactSuffix: " Separator",
					type: CustomSortGroupType.ExactSuffix
				}, {
					combineWithIdx: 4,
					exactPrefix: "Abc",
					sorting: { order: CustomSortOrder.byModifiedTimeReverse, },
					type: CustomSortGroupType.ExactPrefix
				}, {
					combineWithIdx: 4,
					exactSuffix: "Def",
					sorting: { order: CustomSortOrder.byModifiedTimeReverse, },
					type: CustomSortGroupType.ExactSuffix
				}, {
					combineWithIdx: 4,
					sorting: { order: CustomSortOrder.byModifiedTimeReverse, },
					type: CustomSortGroupType.MatchAll
				}, {
					exactText: "Unreachable line",
					type: CustomSortGroupType.ExactName
				}, {
					type: CustomSortGroupType.Outsiders
				}],
				outsidersGroupIdx: 8,
				targetFoldersPaths: ['/']
			}
		})
		expect(result?.sortSpecByWildcard).toBeUndefined()
	})
	it('should correctly parse combine operator, apply explicit complex sorting to combined groups', () => {
		const inputTxtArr: Array<string> = `
			target-folder: /
			< created, a-z desc by-metadata: someMdataFld  // intentionally folder-level, to confirm no inheritance folder->groups
			Nothing
			 > a-z, a-z
			/+ /:files Fi...
			/+ /folders Fo...
			... Separator  
			/+ Abc...
			/+ ...Def
			/+ ...
			 < a-z by-metadata: abc-def, true a-z asc by-metadata: ghi-jkl1
			Unreachable line
			`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual({
			"/": {
				defaultSorting: { order: CustomSortOrder.byCreatedTime, },
				defaultSecondarySorting: {
					order: CustomSortOrder.byMetadataFieldAlphabeticalReverse,
					byMetadata: "someMdataFld"
				},
				groups: [{
					exactText: "Nothing",
					sorting: { order: CustomSortOrder.alphabeticalReverse, },
					secondarySorting: { order: CustomSortOrder.alphabetical, },
					type: CustomSortGroupType.ExactName
				}, {
					combineWithIdx: 1,
					exactPrefix: "Fi",
					filesOnly: true,
					type: CustomSortGroupType.ExactPrefix
				}, {
					combineWithIdx: 1,
					exactPrefix: "Fo",
					foldersOnly: true,
					type: CustomSortGroupType.ExactPrefix
				}, {
					exactSuffix: " Separator",
					type: CustomSortGroupType.ExactSuffix
				}, {
					combineWithIdx: 4,
					exactPrefix: "Abc",
					sorting: {
						order: CustomSortOrder.byMetadataFieldAlphabetical,
						byMetadata: "abc-def",
					},
					secondarySorting: {
						order: CustomSortOrder.byMetadataFieldTrueAlphabetical,
						byMetadata: "ghi-jkl1"
					},
					type: CustomSortGroupType.ExactPrefix
				}, {
					combineWithIdx: 4,
					exactSuffix: "Def",
					sorting: {
						order: CustomSortOrder.byMetadataFieldAlphabetical,
						byMetadata: "abc-def",
					},
					secondarySorting: {
						order: CustomSortOrder.byMetadataFieldTrueAlphabetical,
						byMetadata: "ghi-jkl1"
					},
					type: CustomSortGroupType.ExactSuffix
				}, {
					combineWithIdx: 4,
					sorting: {
						order: CustomSortOrder.byMetadataFieldAlphabetical,
						byMetadata: "abc-def"
					},
					secondarySorting: {
						order: CustomSortOrder.byMetadataFieldTrueAlphabetical,
						byMetadata: "ghi-jkl1"
					},
					type: CustomSortGroupType.MatchAll
				}, {
					exactText: "Unreachable line",
					type: CustomSortGroupType.ExactName
				}, {
					type: CustomSortGroupType.Outsiders
				}],
				outsidersGroupIdx: 8,
				targetFoldersPaths: ['/']
			}
		} as FolderPathToSortSpecMap)
		expect(result?.sortSpecByWildcard).toBeUndefined()
	})
})

const txtInputStandardSortingVariants1: string = `
sorting: standard, sorting: ui selected
/folders:files
  > ui selected desc, standard asc
`

const txtInputStandardSortingVariants2: string = `
order-desc: standard desc, < ui selected asc
/folders:files
  sorting: ui selected asc, order-desc: standard desc
`

const expectedSortSpecsStandardSortingVariants: { [key: string]: CustomSortSpec } = {
	"mock-folder": {
		defaultSorting: { order: CustomSortOrder.standardObsidian, },
		defaultSecondarySorting: { order: CustomSortOrder.standardObsidian, },
		groups: [{
			sorting: { order: CustomSortOrder.standardObsidian, },
			secondarySorting: { order: CustomSortOrder.standardObsidian, },
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['mock-folder']
	}
}

describe('standard sorting (aka Obsidian UI selected)', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should recognize variants of the syntax', () => {
		const inputTxtArr: Array<string> = txtInputStandardSortingVariants1.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecsStandardSortingVariants)
	})
	it('ignores any direction specified in any way', () => {
		const inputTxtArr: Array<string> = txtInputStandardSortingVariants2.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecsStandardSortingVariants)
	})
})

describe('comments and higher level specs in sorting order spec', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('can occur at the end of line', () => {
		const inputTxtArr: Array<string> = `
		> created // An inline comment in sorting order specification
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual({
			"mock-folder": {
				defaultSorting: { order: CustomSortOrder.byCreatedTimeReverse, },
				groups: [{
					type: CustomSortGroupType.Outsiders
				}],
				outsidersGroupIdx: 0,
				targetFoldersPaths: ['mock-folder']
			}
		})
		expect(result?.sortSpecByWildcard).toBeUndefined()
	})
	it('inline always span to the end of line', () => {
		const inputTxtArr: Array<string> = `
		> created //, > modified   <-- he he, the // take it all
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual({
			"mock-folder": {
				defaultSorting: { order: CustomSortOrder.byCreatedTimeReverse, },
				groups: [{
					type: CustomSortGroupType.Outsiders
				}],
				outsidersGroupIdx: 0,
				targetFoldersPaths: ['mock-folder']
			}
		})
		expect(result?.sortSpecByWildcard).toBeUndefined()
	})
	it('ignore 3rd+ sorting level specs', () => {
		const inputTxtArr: Array<string> = `
		> created, < modified, a-z, < true a-z 
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual({
			"mock-folder": {
				defaultSorting: { order: CustomSortOrder.byCreatedTimeReverse, },
				defaultSecondarySorting: { order: CustomSortOrder.byModifiedTime, },
				groups: [{
					type: CustomSortGroupType.Outsiders
				}],
				outsidersGroupIdx: 0,
				targetFoldersPaths: ['mock-folder']
			}
		})
		expect(result?.sortSpecByWildcard).toBeUndefined()
	})
})

describe('multi-level sorting', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should accept direction lexemes in prefix and postfix notations, various variants', () => {
		const inputTxtArr: Array<string> = `
		a pre
		  order-asc: true a-z, order-asc: modified
		a pre 2
		  order-asc: true a-z., < modified
		a post 1
		  order-asc: true a-z, modified order-asc
		a post 2
		  order-asc: true a-z, modified asc
		a post
		  order-asc: true a-z, modified <
		a none
		  order-asc: true a-z, modified
		a unspecified
		  order-asc: true a-z, sorting: modified
		a dbl specified
		  order-asc: true a-z asc, < modified <
		d pre
		  order-desc: true a-z, order-desc: modified
		d pre 2
		  order-desc: true a-z, > modified
		d post 1
		  order-desc: true a-z, modified order-desc
		d post 2
		  order-desc: true a-z, modified desc
		d post
		  order-desc: true a-z, modified >
		d none
		  order-desc: true a-z., modified
		d unspecified
		  order-desc: true a-z, sorting: modified
		d dbl specified
		  order-desc: true a-z desc, > modified >
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual({
			"mock-folder": {
				groups: [{
					exactText: "a pre",
					sorting: { order: CustomSortOrder.trueAlphabetical, },
					secondarySorting: { order: CustomSortOrder.byModifiedTime, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "a pre 2",
					sorting: { order: CustomSortOrder.trueAlphabeticalWithFileExt, },
					secondarySorting: { order: CustomSortOrder.byModifiedTime, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "a post 1",
					sorting: { order: CustomSortOrder.trueAlphabetical, },
					secondarySorting: { order: CustomSortOrder.byModifiedTime, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "a post 2",
					sorting: { order: CustomSortOrder.trueAlphabetical, },
					secondarySorting: { order: CustomSortOrder.byModifiedTime, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "a post",
					sorting: { order: CustomSortOrder.trueAlphabetical, },
					secondarySorting: { order: CustomSortOrder.byModifiedTime, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "a none",
					sorting: { order: CustomSortOrder.trueAlphabetical, },
					secondarySorting: { order: CustomSortOrder.byModifiedTime, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "a unspecified",
					sorting: { order: CustomSortOrder.trueAlphabetical, },
					secondarySorting: { order: CustomSortOrder.byModifiedTime, },
					type: CustomSortGroupType.ExactName
				}, {
					exactText: "a dbl specified",
					sorting: { order: CustomSortOrder.trueAlphabetical, },
					secondarySorting: { order: CustomSortOrder.byModifiedTime, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "d pre",
					sorting: { order: CustomSortOrder.trueAlphabeticalReverse, },
					secondarySorting: { order: CustomSortOrder.byModifiedTimeReverse, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "d pre 2",
					sorting: { order: CustomSortOrder.trueAlphabeticalReverse, },
					secondarySorting: { order: CustomSortOrder.byModifiedTimeReverse, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "d post 1",
					sorting: { order: CustomSortOrder.trueAlphabeticalReverse, },
					secondarySorting: { order: CustomSortOrder.byModifiedTimeReverse, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "d post 2",
					sorting: { order: CustomSortOrder.trueAlphabeticalReverse, },
					secondarySorting: { order: CustomSortOrder.byModifiedTimeReverse, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "d post",
					sorting: { order: CustomSortOrder.trueAlphabeticalReverse, },
					secondarySorting: { order: CustomSortOrder.byModifiedTimeReverse, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "d none",
					sorting: { order: CustomSortOrder.trueAlphabeticalReverseWithFileExt, },
					secondarySorting: { order: CustomSortOrder.byModifiedTime, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "d unspecified",
					sorting: { order: CustomSortOrder.trueAlphabeticalReverse, },
					secondarySorting: { order: CustomSortOrder.byModifiedTime, },
					type: CustomSortGroupType.ExactName
				}, {
					exactText: "d dbl specified",
					sorting: { order: CustomSortOrder.trueAlphabeticalReverse, },
					secondarySorting: { order: CustomSortOrder.byModifiedTimeReverse, },
					type: CustomSortGroupType.ExactName
				},{
					type: CustomSortGroupType.Outsiders
				}],
				outsidersGroupIdx: 16,
				targetFoldersPaths: ['mock-folder']
			}
		})
		expect(result?.sortSpecByWildcard).toBeUndefined()
	})
	it('should correctly parse legacy examples', () => {
		const inputTxtArr: Array<string> = `
		a c a
		  < a-z, created asc
		a c d
		  < a-z, created desc
		a ac a
		  < a-z., advanced created asc
		a ac d
		  < a-z, advanced created desc
		a m a
		  < a-z, modified asc
		a m d
		  < a-z, modified desc
		a am a
		  < a-z, advanced modified asc
		a am d
		  < a-z, advanced modified desc
		d c a
		  > a-z., created asc
		d c d
		  > a-z, created desc
		d ac a
		  > a-z, advanced created asc
		d ac d
		  > a-z, advanced created desc
		d m a
		  > a-z, modified asc
		d m d
		  > a-z, modified desc
		d am a
		  > a-z, advanced modified asc
		d am d
		  > a-z, advanced modified desc	
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual({
			"mock-folder": {
				groups: [{
					exactText: "a c a",
					sorting: { order: CustomSortOrder.alphabetical, },
					secondarySorting: { order: CustomSortOrder.byCreatedTime, },
					type: CustomSortGroupType.ExactName
				}, {
					exactText: "a c d",
					sorting: { order: CustomSortOrder.alphabetical, },
					secondarySorting: { order: CustomSortOrder.byCreatedTimeReverse, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "a ac a",
					sorting: { order: CustomSortOrder.alphabeticalWithFileExt, },
					secondarySorting: { order: CustomSortOrder.byCreatedTimeAdvanced, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "a ac d",
					sorting: { order: CustomSortOrder.alphabetical, },
					secondarySorting: { order: CustomSortOrder.byCreatedTimeReverseAdvanced, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "a m a",
					sorting: { order: CustomSortOrder.alphabetical, },
					secondarySorting: { order: CustomSortOrder.byModifiedTime, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "a m d",
					sorting: { order: CustomSortOrder.alphabetical, },
					secondarySorting: { order: CustomSortOrder.byModifiedTimeReverse, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "a am a",
					sorting: { order: CustomSortOrder.alphabetical, },
					secondarySorting: { order: CustomSortOrder.byModifiedTimeAdvanced, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "a am d",
					sorting: { order: CustomSortOrder.alphabetical, },
					secondarySorting: { order: CustomSortOrder.byModifiedTimeReverseAdvanced, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "d c a",
					sorting: { order: CustomSortOrder.alphabeticalReverseWithFileExt, },
					secondarySorting: { order: CustomSortOrder.byCreatedTime, },
					type: CustomSortGroupType.ExactName
				}, {
					exactText: "d c d",
					sorting: { order: CustomSortOrder.alphabeticalReverse, },
					secondarySorting: { order: CustomSortOrder.byCreatedTimeReverse, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "d ac a",
					sorting: { order: CustomSortOrder.alphabeticalReverse, },
					secondarySorting: { order: CustomSortOrder.byCreatedTimeAdvanced, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "d ac d",
					sorting: { order: CustomSortOrder.alphabeticalReverse, },
					secondarySorting: { order: CustomSortOrder.byCreatedTimeReverseAdvanced, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "d m a",
					sorting: { order: CustomSortOrder.alphabeticalReverse, },
					secondarySorting: { order: CustomSortOrder.byModifiedTime, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "d m d",
					sorting: { order: CustomSortOrder.alphabeticalReverse, },
					secondarySorting: { order: CustomSortOrder.byModifiedTimeReverse, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "d am a",
					sorting: { order: CustomSortOrder.alphabeticalReverse, },
					secondarySorting: { order: CustomSortOrder.byModifiedTimeAdvanced, },
					type: CustomSortGroupType.ExactName
				},{
					exactText: "d am d",
					sorting: { order: CustomSortOrder.alphabeticalReverse, },
					secondarySorting: { order: CustomSortOrder.byModifiedTimeReverseAdvanced, },
					type: CustomSortGroupType.ExactName
				},{
					type: CustomSortGroupType.Outsiders
				}],
				outsidersGroupIdx: 16,
				targetFoldersPaths: ['mock-folder']
			}
		})
		expect(result?.sortSpecByWildcard).toBeUndefined()
	})
})

describe('the sorting: prefix', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should default to ascending, if not specified (primary only)', () => {
		const inputTxtArr: Array<string> = `
		sorting: a-z
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual({
			'mock-folder': {
				defaultSorting: { order: CustomSortOrder.alphabetical, },
				groups: [{
					type: CustomSortGroupType.Outsiders
				}],
				outsidersGroupIdx: 0,
				targetFoldersPaths: ['mock-folder']
			}
		})
	})
	it('should default to ascending, if not specified (primary and secondary levels)', () => {
		const inputTxtArr: Array<string> = `
		sorting: true a-z, sorting: advanced modified
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual({
			'mock-folder': {
				defaultSorting: { order: CustomSortOrder.trueAlphabetical, },
				defaultSecondarySorting: { order: CustomSortOrder.byModifiedTimeAdvanced, },
				groups: [{
					type: CustomSortGroupType.Outsiders
				}],
				outsidersGroupIdx: 0,
				targetFoldersPaths: ['mock-folder']
			}
		})
	})
	it('should use postfix-specified direction (primary only)', () => {
		const inputTxtArr: Array<string> = `
		sorting: a-z desc
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual({
			'mock-folder': {
				defaultSorting: { order: CustomSortOrder.alphabeticalReverse, },
				groups: [{
					type: CustomSortGroupType.Outsiders
				}],
				outsidersGroupIdx: 0,
				targetFoldersPaths: ['mock-folder']
			}
		})
	})
	it('should use postfix-specified direction (primary and secondary levels)', () => {
		const inputTxtArr: Array<string> = `
		sorting: true a-z order-desc, sorting: advanced modified desc
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual({
			'mock-folder': {
				defaultSorting: { order: CustomSortOrder.trueAlphabeticalReverse, },
				defaultSecondarySorting: { order: CustomSortOrder.byModifiedTimeReverseAdvanced, },
				groups: [{
					type: CustomSortGroupType.Outsiders
				}],
				outsidersGroupIdx: 0,
				targetFoldersPaths: ['mock-folder']
			}
		})
	})
	it('secondary should not inherit direction from primary', () => {
		const inputTxtArr: Array<string> = `
		/folders:files.
		  sorting: a-z. desc, sorting: advanced modified
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual({
			'mock-folder': {
				groups: [{
					sorting: { order: CustomSortOrder.alphabeticalReverseWithFileExt, },
					secondarySorting: { order: CustomSortOrder.byModifiedTimeAdvanced, },
					type: CustomSortGroupType.Outsiders
				}],
				outsidersGroupIdx: 0,
				targetFoldersPaths: ['mock-folder']
			}
		})
	})
})

const txtInputTargetFolderMultiSpecA: string = `
target-folder: .
< a-z
target-folder: ./*
> a-z
target-folder: ./.../
< modified
`

const txtInputTargetFolderMultiSpecB: string = `
target-folder: ./*
> a-z
target-folder: ./.../
< modified
target-folder: .
< a-z
`

const expectedSortSpecForMultiSpecAandB: { [key: string]: CustomSortSpec } = {
	'mock-folder': {
		defaultSorting: { order: CustomSortOrder.alphabetical, },
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['mock-folder']
	}
}

const expectedWildcardMatchingTreeForMultiSpecAandB: FolderMatchingTreeNode<CustomSortSpec> = {
	subtree: {
		"mock-folder": {
			matchAll: {
				defaultSorting: { order: CustomSortOrder.alphabeticalReverse },
				"groups": [{
					"type": CustomSortGroupType.Outsiders
					}],
				"outsidersGroupIdx": 0,
				"targetFoldersPaths": ["mock-folder/*"]
			},
			matchChildren: {
				defaultSorting: { order: CustomSortOrder.byModifiedTime },
				"groups": [{
					"type": CustomSortGroupType.Outsiders
					}],
				"outsidersGroupIdx": 0,
				"targetFoldersPaths": ["mock-folder/.../"]
			},
			name: "mock-folder",
			subtree: {}
		}
	}
}

const txtInputTargetFolderMultiSpecC: string = `
target-folder: ./*
> a-z
target-folder: ./.../
`

const expectedSortSpecForMultiSpecC: { [key: string]: CustomSortSpec } = {
	'mock-folder': {
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['mock-folder/.../']
	}
}

const expectedWildcardMatchingTreeForMultiSpecC: FolderMatchingTreeNode<CustomSortSpec> = {
	subtree: {
		"mock-folder": {
			matchAll: {
				defaultSorting: { order: CustomSortOrder.alphabeticalReverse },
				"groups": [{
					"type": CustomSortGroupType.Outsiders
				}],
				"outsidersGroupIdx": 0,
				"targetFoldersPaths": ["mock-folder/*"]
			},
			matchChildren: {
				"groups": [{
					"type": CustomSortGroupType.Outsiders
				}],
				"outsidersGroupIdx": 0,
				"targetFoldersPaths": ["mock-folder/.../"]
			},
			name: "mock-folder",
			subtree: {}
		}
	}
}

const txtInputTargetFolderMultiSpecD: string = `
target-folder: ./*
`

const txtInputTargetFolderMultiSpecD_implicitCase: string = `
  // typically implicit specs come context-free, no notion of current folder, that's why using explicit target-folder path
target-folder: mock-folder/*
  // Reverse order to distinguish between implicit and explicit spec
> a-z
`

const expectedSortSpecForMultiSpecD: { [key: string]: CustomSortSpec } = {
	'mock-folder': {
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['mock-folder/*']
	}
}

const expectedSortSpecForMultiSpecD_implicitCase: { [key: string]: CustomSortSpec } = {
	'mock-folder': {
		defaultSorting: { order: CustomSortOrder.alphabeticalReverse, },
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['mock-folder/*'],
		implicit: true
	}
}

const expectedWildcardMatchingTreeForMultiSpecD: FolderMatchingTreeNode<CustomSortSpec> = {
	subtree: {
		"mock-folder": {
			matchAll: {
				"groups": [{
					"type": CustomSortGroupType.Outsiders
				}],
				"outsidersGroupIdx": 0,
				"targetFoldersPaths": ["mock-folder/*"]
			},
			name: "mock-folder",
			subtree: {}
		}
	}
}

const expectedWildcardMatchingTreeForMultiSpecD_implicitCase: FolderMatchingTreeNode<CustomSortSpec> = {
	subtree: {
		"mock-folder": {
			matchAll: {
				defaultSorting: { order: CustomSortOrder.alphabeticalReverse, },
				"groups": [{
					"type": CustomSortGroupType.Outsiders
				}],
				"outsidersGroupIdx": 0,
				"targetFoldersPaths": ["mock-folder/*"],
				implicit: true
			},
			name: "mock-folder",
			subtree: {}
		}
	}
}

const txtInputTargetFolderMultiSpecE: string = `
target-folder: mock-folder/...
`

const txtInputTargetFolderMultiSpecE_implicitCase: string = `
  // typically implicit specs come context-free, no notion of current folder, that's why using explicit target-folder path
target-folder: mock-folder/...
  // Reverse order to distinguish between implicit and explicit spec
> a-z
`

const expectedSortSpecForMultiSpecE: { [key: string]: CustomSortSpec } = {
	'mock-folder': {
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['mock-folder/...']
	}
}

const expectedSortSpecForMultiSpecE_implicitCase: { [key: string]: CustomSortSpec } = {
	'mock-folder': {
		defaultSorting: { order: CustomSortOrder.alphabeticalReverse, },
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['mock-folder/...'],
		implicit: true
	}
}

const expectedWildcardMatchingTreeForMultiSpecE: FolderMatchingTreeNode<CustomSortSpec> = {
	subtree: {
		"mock-folder": {
			matchChildren: {
				"groups": [{
					"type": CustomSortGroupType.Outsiders
				}],
				"outsidersGroupIdx": 0,
				"targetFoldersPaths": ["mock-folder/..."]
			},
			name: "mock-folder",
			subtree: {}
		}
	}
}

const expectedWildcardMatchingTreeForMultiSpecE_implicitCase: FolderMatchingTreeNode<CustomSortSpec> = {
	subtree: {
		"mock-folder": {
			matchChildren: {
				defaultSorting: { order: CustomSortOrder.alphabeticalReverse, },
				"groups": [{
					"type": CustomSortGroupType.Outsiders
				}],
				"outsidersGroupIdx": 0,
				"targetFoldersPaths": ["mock-folder/..."],
				implicit: true
			},
			name: "mock-folder",
			subtree: {}
		}
	}
}

const expectedWildcardMatchingTreeForMultiSpecDplusE_implicitCase: FolderMatchingTreeNode<CustomSortSpec> = {
	subtree: {
		"mock-folder": {
			matchAll: {
				"groups": [{
					"type": CustomSortGroupType.Outsiders
				}],
				"outsidersGroupIdx": 0,
				"targetFoldersPaths": ["mock-folder/*"]
			},
			matchChildren: {
				defaultSorting: { order: CustomSortOrder.alphabeticalReverse, },
				"groups": [{
					"type": CustomSortGroupType.Outsiders
				}],
				"outsidersGroupIdx": 0,
				"targetFoldersPaths": ["mock-folder/..."],
				implicit: true
			},
			name: "mock-folder",
			subtree: {}
		}
	}
}

const txtInputTargetFolderMultiSpecF_implicitCase: string = `
  // typically implicit specs come context-free, no notion of current folder, that's why using explicit target-folder path
target-folder: mock-folder
  // Reverse order to distinguish between implicit and explicit spec
> a-z
`

const expectedSortSpecForMultiSpecF_implicitCase: { [key: string]: CustomSortSpec } = {
	'mock-folder': {
		defaultSorting: { order: CustomSortOrder.alphabeticalReverse, },
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['mock-folder'],
		implicit: true
	}
}

describe('SortingSpecProcessor path wildcard priorities', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should not raise error for multiple spec for the same path and choose correct spec, case A', () => {
		const inputTxtArr: Array<string> = txtInputTargetFolderMultiSpecA.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForMultiSpecAandB)
		expect(result?.sortSpecByWildcard?.tree).toEqual(expectedWildcardMatchingTreeForMultiSpecAandB)
	})
	it('should not raise error for multiple spec for the same path and choose correct spec, case B', () => {
		const inputTxtArr: Array<string> = txtInputTargetFolderMultiSpecB.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForMultiSpecAandB)
		expect(result?.sortSpecByWildcard?.tree).toEqual(expectedWildcardMatchingTreeForMultiSpecAandB)
	})
	it('should not raise error for multiple spec for the same path and choose correct spec, case C', () => {
		const inputTxtArr: Array<string> = txtInputTargetFolderMultiSpecC.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForMultiSpecC)
		expect(result?.sortSpecByWildcard?.tree).toEqual(expectedWildcardMatchingTreeForMultiSpecC)
	})
	it('should not raise error for multiple spec for the same path and choose correct spec, case D', () => {
		const inputTxtArr: Array<string> = txtInputTargetFolderMultiSpecD.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForMultiSpecD)
		expect(result?.sortSpecByWildcard?.tree).toEqual(expectedWildcardMatchingTreeForMultiSpecD)
	})
	it('should not raise error for multiple spec for the same path and choose correct spec, case D - with implicit spec', () => {
		const inputTxtArrImplicit: Array<string> = txtInputTargetFolderMultiSpecD_implicitCase.split('\n')
		const resultImplicit = processor.parseSortSpecFromText(inputTxtArrImplicit, 'implicit ignored param', 'implicit ignored param', null, true)
		expect(resultImplicit?.sortSpecByPath).toEqual(expectedSortSpecForMultiSpecD_implicitCase)
		expect(resultImplicit?.sortSpecByWildcard?.tree).toEqual(expectedWildcardMatchingTreeForMultiSpecD_implicitCase)
		const inputTxtArrExplicit: Array<string> = txtInputTargetFolderMultiSpecD.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArrExplicit, 'mock-folder', 'custom-name-note.md', resultImplicit)
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForMultiSpecD)
		expect(result?.sortSpecByWildcard?.tree).toEqual(expectedWildcardMatchingTreeForMultiSpecD)
	})
	it('should not raise error for multiple spec for the same path and choose correct spec, case E', () => {
		const inputTxtArr: Array<string> = txtInputTargetFolderMultiSpecE.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForMultiSpecE)
		expect(result?.sortSpecByWildcard?.tree).toEqual(expectedWildcardMatchingTreeForMultiSpecE)
	})
	it('should not raise error for multiple spec for the same path and choose correct spec, case E - with implicit spec', () => {
		const inputTxtArrImplicit: Array<string> = txtInputTargetFolderMultiSpecE_implicitCase.split('\n')
		const resultImplicit = processor.parseSortSpecFromText(inputTxtArrImplicit, 'implicit ignored param', 'implicit ignored param', null, true)
		expect(resultImplicit?.sortSpecByPath).toEqual(expectedSortSpecForMultiSpecE_implicitCase)
		expect(resultImplicit?.sortSpecByWildcard?.tree).toEqual(expectedWildcardMatchingTreeForMultiSpecE_implicitCase)
		const inputTxtArrExplicit: Array<string> = txtInputTargetFolderMultiSpecE.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArrExplicit, 'mock-folder', 'custom-name-note.md', resultImplicit)
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForMultiSpecE)
		expect(result?.sortSpecByWildcard?.tree).toEqual(expectedWildcardMatchingTreeForMultiSpecE)
	})
	it('should not raise error for multiple spec for the same path and choose correct spec, mixed case D+E - with implicit spec, which looses all', () => {
		const inputTxtArrImplicit: Array<string> = txtInputTargetFolderMultiSpecE_implicitCase.split('\n')
		const resultImplicit = processor.parseSortSpecFromText(inputTxtArrImplicit, 'implicit ignored param', 'implicit ignored param', null, true)
		expect(resultImplicit?.sortSpecByPath).toEqual(expectedSortSpecForMultiSpecE_implicitCase)
		expect(resultImplicit?.sortSpecByWildcard?.tree).toEqual(expectedWildcardMatchingTreeForMultiSpecE_implicitCase)
		const inputTxtArrExplicit: Array<string> = txtInputTargetFolderMultiSpecD.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArrExplicit, 'mock-folder', 'custom-name-note.md', resultImplicit)
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForMultiSpecD)
		expect(result?.sortSpecByWildcard?.tree).toEqual(expectedWildcardMatchingTreeForMultiSpecDplusE_implicitCase)
	})
	it('should not raise error for multiple spec for the same path and choose correct spec, mixed case E+F => implicit by name', () => {
		const inputTxtArrImplicit: Array<string> = txtInputTargetFolderMultiSpecF_implicitCase.split('\n')
		const resultImplicit = processor.parseSortSpecFromText(inputTxtArrImplicit, 'implicit ignored param', 'implicit ignored param', null, true)
		expect(resultImplicit?.sortSpecByPath).toEqual(expectedSortSpecForMultiSpecF_implicitCase)
		expect(resultImplicit?.sortSpecByWildcard?.tree).toBeUndefined()
		const inputTxtArrExplicit: Array<string> = txtInputTargetFolderMultiSpecE.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArrExplicit, 'mock-folder', 'custom-name-note.md', resultImplicit)
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForMultiSpecF_implicitCase)
		expect(result?.sortSpecByWildcard?.tree).toEqual(expectedWildcardMatchingTreeForMultiSpecE)
	})
})

const txtInputAdvancedFolderDateSortingMethods: string = `
target-folder: A
< advanced modified
target-folder: B
> advanced modified
target-folder: C
< advanced created
target-folder: D
> advanced created
target-folder: AA
/folders
 < advanced modified
/:files
 > advanced modified
/folders Archive...
 < advanced created
/:files Archive...
 > advanced created
/folders Deep1...
 < advanced recursive created
/:files Deep2...
 > advanced recursive created
/folders Deep3...
 < advanced recursive modified
/:files Deep4...
 > advanced recursive modified
`

const expectedSortSpecForAdvancedFolderDateSortingMethods: { [key: string]: CustomSortSpec } = {
	'A': {
		defaultSorting: { order: CustomSortOrder.byModifiedTimeAdvanced, },
		groups: [{
			type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['A']
	},
	'B': {
		defaultSorting: { order: CustomSortOrder.byModifiedTimeReverseAdvanced, },
		groups: [{
				type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['B']
	},
	'C': {
		defaultSorting: { order: CustomSortOrder.byCreatedTimeAdvanced, },
		groups: [{
				type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['C']
	},
	'D': {
		defaultSorting: { order: CustomSortOrder.byCreatedTimeReverseAdvanced, },
		groups: [{
				type: CustomSortGroupType.Outsiders
		}],
		outsidersGroupIdx: 0,
		targetFoldersPaths: ['D']
	},
	'AA': {
		groups: [{
				foldersOnly: true,
				sorting: { order: CustomSortOrder.byModifiedTimeAdvanced, },
				type: CustomSortGroupType.Outsiders
		}, {
				filesOnly: true,
				sorting: { order: CustomSortOrder.byModifiedTimeReverseAdvanced, },
				type: CustomSortGroupType.Outsiders
		}, {
				exactPrefix: 'Archive',
				foldersOnly: true,
				sorting: { order: CustomSortOrder.byCreatedTimeAdvanced, },
				type: CustomSortGroupType.ExactPrefix
		}, {
				exactPrefix: 'Archive',
				filesOnly: true,
				sorting: { order: CustomSortOrder.byCreatedTimeReverseAdvanced, },
				type: CustomSortGroupType.ExactPrefix
		}, {
				exactPrefix: 'Deep1',
				foldersOnly: true,
				sorting: { order: CustomSortOrder.byCreatedTimeAdvancedRecursive, },
				type: CustomSortGroupType.ExactPrefix
		}, {
				exactPrefix: 'Deep2',
				filesOnly: true,
				sorting: { order: CustomSortOrder.byCreatedTimeReverseAdvancedRecursive, },
				type: CustomSortGroupType.ExactPrefix
		}, {
				exactPrefix: 'Deep3',
				foldersOnly: true,
				sorting: { order: CustomSortOrder.byModifiedTimeAdvancedRecursive, },
				type: CustomSortGroupType.ExactPrefix
		}, {
				exactPrefix: 'Deep4',
				filesOnly: true,
				sorting: { order: CustomSortOrder.byModifiedTimeReverseAdvancedRecursive, },
				type: CustomSortGroupType.ExactPrefix
		}],
		outsidersFilesGroupIdx: 1,
		outsidersFoldersGroupIdx: 0,
		targetFoldersPaths: ['AA']
	}
}

describe('SortingSpecProcessor advanced folder-date based sorting methods', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it('should not raise error for multiple spec for the same path and choose correct spec, case A', () => {
		const inputTxtArr: Array<string> = txtInputAdvancedFolderDateSortingMethods.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result?.sortSpecByPath).toEqual(expectedSortSpecForAdvancedFolderDateSortingMethods)
		expect(result?.sortSpecByWildcard).toBeUndefined()
	})
})

const errorsLogger = jest.fn();

const ERR_PREFIX = 'Sorting specification problem:'
const ERR_SUFFIX = '---encountered in sorting spec in file mock-folder/custom-name-note.md'
const ERR_SUFFIX_IN_LINE = (n: number) => `---encountered in line ${n} of sorting spec in file mock-folder/custom-name-note.md`
const ERR_LINE_TXT = (txt: string) => `Content of problematic line: "${txt}"`

const txtInputErrorDupTargetFolder: string = `
target-folder: AAA
:::: AAA
> Modified
`

const txtInputErrorMissingSpaceTargetFolderAttr: string = `
target-folder:AAA
:::: AAA
> Modified
`
const txtInputErrorEmptyValueOfTargetFolderAttr: string = `
target-folder:
:::: AAA
> Modified
`
// There is a trailing space character in the first line
const txtInputErrorSpaceAsValueOfTargetFolderAttr: string = `
TARGET-FOLDER: 
:::: AAA
> Modified
`
const txtInputErrorSpaceAsValueOfAscendingAttr: string = `
ORDER-ASC: 
`
const txtInputErrorInvalidValueOfDescendingAttr: string = `
/folders
 > definitely not correct
`
const txtInputErrorNoSpaceDescendingAttr: string = `
/:files Chapter ...
Order-DESC:MODIFIED
`
const txtInputErrorItemToHideWithNoValue: string = `
target-folder: AAA
--%
`
const txtInputErrorTooManyNumericSortSymbols: string = `
% Chapter\\R+ ... page\\d+ 
`

/* No longer applicable
const txtInputErrorNestedStandardObsidianSortAttr: string = `
target-folder: AAA
/ Some folder
 sorting: standard
`
*/

const txtInputErrorPriorityEmptyFilePattern: string = `
/!! /:
`

const txtInputErrorPriorityEmptyFolderPattern: string = `
/!!! /
`

const txtInputErrorPriorityEmptyPattern: string = `
/! %
`

const txtInputErrorUnsupportedOrderForByMetadata: string = `
< modified by-metadata:
`

const txtInputEmptySpec: string = ``
const txtInputOnlyCommentsSpec: string = `
// Some comment

// Another comment below empty line
`

describe('SortingSpecProcessor error detection and reporting', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor(errorsLogger);
		errorsLogger.mockReset()
	});
	it('should recognize error: target folder name duplicated (edge case)', () => {
		const inputTxtArr: Array<string> = txtInputErrorDupTargetFolder.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(1)
		expect(errorsLogger).toHaveBeenCalledWith(`${ERR_PREFIX} 2:DuplicateSortSpecForSameFolder Duplicate sorting spec for folder AAA ${ERR_SUFFIX}`)
	})
	it('should recognize error: no space before target folder name ', () => {
		const inputTxtArr: Array<string> = txtInputErrorMissingSpaceTargetFolderAttr.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1, `${ERR_PREFIX} 6:NoSpaceBetweenAttributeAndValue Space required after attribute name "target-folder:" ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger
		).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('target-folder:AAA'))
	})
	it('should recognize error: no value for target folder attr (immediate endline)', () => {
		const inputTxtArr: Array<string> = txtInputErrorEmptyValueOfTargetFolderAttr.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 5:MissingAttributeValue Attribute "target-folder:" requires a value to follow ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('target-folder:'))
	})
	it('should recognize error: no value for target folder attr (space only)', () => {
		const inputTxtArr: Array<string> = txtInputErrorSpaceAsValueOfTargetFolderAttr.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 5:MissingAttributeValue Invalid target folder specification: "TARGET-FOLDER:" requires a value to follow ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('TARGET-FOLDER: '))
	})
	it('should recognize error: no value for ascending sorting attr (space only)', () => {
		const inputTxtArr: Array<string> = txtInputErrorSpaceAsValueOfAscendingAttr.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 5:MissingAttributeValue Invalid sorting order: "ORDER-ASC:" requires a value to follow ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('ORDER-ASC: '))
	})
	it('should recognize error: invalid value for descending sorting attr (space only)', () => {
		const inputTxtArr: Array<string> = txtInputErrorInvalidValueOfDescendingAttr.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Primary sorting order contains unrecognized text: >>> definitely not correct <<< ${ERR_SUFFIX_IN_LINE(3)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT(' > definitely not correct'))
	})
	it('should recognize error: no space before value for descending sorting attr (space only)', () => {
		const inputTxtArr: Array<string> = txtInputErrorNoSpaceDescendingAttr.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 6:NoSpaceBetweenAttributeAndValue Space required after attribute name "Order-DESC:" ${ERR_SUFFIX_IN_LINE(3)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('Order-DESC:MODIFIED'))
	})
	it('should recognize error: item to hide requires exact name with ext', () => {
		const inputTxtArr: Array<string> = txtInputErrorItemToHideWithNoValue.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 11:ItemToHideExactNameWithExtRequired Exact name with ext of file or folders to hide is required ${ERR_SUFFIX_IN_LINE(3)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('--%'))
	})
	it('should recognize error: too many numeric sorting indicators in a line', () => {
		const inputTxtArr: Array<string> = txtInputErrorTooManyNumericSortSymbols.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 9:TooManySortingSymbols Maximum one sorting symbol allowed per line ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('% Chapter\\R+ ... page\\d+ '))
	})
	/* Problem no longer applicable
	it('should recognize error: nested standard obsidian sorting attribute', () => {
		const inputTxtArr: Array<string> = txtInputErrorNestedStandardObsidianSortAttr.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 14:StandardObsidianSortAllowedOnlyAtFolderLevel The standard Obsidian sort order is only allowed at a folder level (not nested syntax) ${ERR_SUFFIX_IN_LINE(4)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT(' sorting: standard'))
	})
	 */
	it('should recognize error: priority indicator alone', () => {
		const inputTxtArr: Array<string> = `
		/!
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 15:PriorityNotAllowedOnOutsidersGroup Priority is not allowed for sorting group with empty match-pattern ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('/!'))
	})
	it('should recognize error: multiple priority indicators alone', () => {
		const inputTxtArr: Array<string> = `
		/! /!! /!!!
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 16:TooManyPriorityPrefixes Only one priority prefix allowed on sorting group ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('/! /!! /!!!'))
	})
	it('should recognize error: multiple priority indicators', () => {
		const inputTxtArr: Array<string> = `
		/!!! /!!! Abc\.d+ ...
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 16:TooManyPriorityPrefixes Only one priority prefix allowed on sorting group ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('/!!! /!!! Abc\.d+ ...'))
	})
	it('should recognize error: priority indicator with empty file pattern', () => {
		const inputTxtArr: Array<string> = txtInputErrorPriorityEmptyFilePattern.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 15:PriorityNotAllowedOnOutsidersGroup Priority is not allowed for sorting group with empty match-pattern ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('/!! /:'))
	})
	it('should recognize error: priority indicator with empty folder pattern', () => {
		const inputTxtArr: Array<string> = txtInputErrorPriorityEmptyFolderPattern.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 15:PriorityNotAllowedOnOutsidersGroup Priority is not allowed for sorting group with empty match-pattern ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('/!!! /'))
	})
	it('should recognize error: priority indicator with empty pattern', () => {
		const inputTxtArr: Array<string> = txtInputErrorPriorityEmptyPattern.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 15:PriorityNotAllowedOnOutsidersGroup Priority is not allowed for sorting group with empty match-pattern ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('/! %'))
	})
	it('should recognize error of combining: sorting order on first group', () => {
		const inputTxtArr: Array<string> = `
		/+ Abc
		 > modified
		/+ /:files def
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(1)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 20:OnlyLastCombinedGroupCanSpecifyOrder Predecessor group of combined group cannot contain order specification. Put it at the last of group in combined groups ${ERR_SUFFIX}`)
	})
	it('should recognize error of combining: sorting order not on last group', () => {
		const inputTxtArr: Array<string> = `
		/+ Abc
		/+ ...Def
		/+ Ghi...
		 > modified
		/+ /:files def
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(1)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 20:OnlyLastCombinedGroupCanSpecifyOrder Predecessor group of combined group cannot contain order specification. Put it at the last of group in combined groups ${ERR_SUFFIX}`)
	})
	it('should recognize error of combining: combining not allowed for outsiders group', () => {
		const inputTxtArr: Array<string> = `
		/+ %
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 17:CombiningNotAllowedOnOutsidersGroup Combining is not allowed for sorting group with empty match-pattern ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('/+ %'))
	})
	it('should recognize error of combining: combining not allowed for outsiders priority group', () => {
		const inputTxtArr: Array<string> = `
		/+ /! /
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 15:PriorityNotAllowedOnOutsidersGroup Priority is not allowed for sorting group with empty match-pattern ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('/+ /! /'))
	})
	it('should recognize error of combining: multiple combine operators', () => {
		const inputTxtArr: Array<string> = `
		/+ /! /+ /: Something
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 18:TooManyCombinePrefixes Only one combining prefix allowed on sorting group ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('/+ /! /+ /: Something'))
	})
	it('should recognize error: too many sorting group type prefixes', () => {
		const inputTxtArr: Array<string> = `
		/folders /:files Hello
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 21:TooManyGroupTypePrefixes Only one sorting group type prefix allowed on sorting group ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('/folders /:files Hello'))
	})
	it('should recognize error: priority prefix after sorting group type prefixe', () => {
		const inputTxtArr: Array<string> = `
		/folders /+ /! Hello
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 22:PriorityPrefixAfterGroupTypePrefix Priority prefix must be used before sorting group type indicator ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('/folders /+ /! Hello'))
	})
	it('should recognize error: combine prefix after sorting group type prefix', () => {
		const inputTxtArr: Array<string> = `
		/folders /+ Hello
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 23:CombinePrefixAfterGroupTypePrefix Combining prefix must be used before sorting group type indicator ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('/folders /+ Hello'))
	})
	it('should recognize empty spec', () => {
		const inputTxtArr: Array<string> = txtInputEmptySpec.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(0)
	})
	it.each([
		'% \\.d+...',
		'% ...\\d+',
		'% Chapter\\R+... page',
		'% Section ...\\-r+page'
	])('should recognize error: numeric sorting symbol adjacent to wildcard in >%s<', (s: string) => {
		const inputTxtArr: Array<string> = s.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 10:SortingSymbolAdjacentToWildcard Sorting symbol must not be directly adjacent to a wildcard because of potential performance problem. An additional explicit separator helps in such case. ${ERR_SUFFIX_IN_LINE(1)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT(s))
	})
	it.each([
		'% \\.d+\\d...',
		'% ...[0-9]\\d+',
		'% Chapter\\R+\\d... page',
		'% Section ...[0-9]\\-r+page'
	])('should not recognize adjacency error in >%s<', (s: string) => {
		const inputTxtArr: Array<string> = s.split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).not.toBeNull()
		expect(errorsLogger).not.toHaveBeenCalled()
	})
	it('should recognize empty regexp of target-folder:', () => {
		const inputTxtArr: Array<string> = `
		target-folder: regexp:  
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(1)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 27:InvalidOrEmptyFolderMatchingRegexp Invalid or empty folder regexp expression <> ${ERR_SUFFIX}`)
	})
	it('should recognize error in regexp of target-folder:', () => {
		const inputTxtArr: Array<string> = `
		target-folder: regexp: bla (
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(1)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 27:InvalidOrEmptyFolderMatchingRegexp Invalid or empty folder regexp expression <bla (> ${ERR_SUFFIX}`)
	})
	it('should recognize empty name in target-folder: name:', () => {
		const inputTxtArr: Array<string> = `
		target-folder: name:      
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(1)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 26:EmptyFolderNameToMatch Empty 'target-folder: name:' value ${ERR_SUFFIX}`)
	})
	it('should recognize duplicate name in target-folder: name:', () => {
		const inputTxtArr: Array<string> = `
		target-folder: name: 123
		target-folder: name: xyz
		target-folder: name: 123
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(1)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 25:DuplicateByNameSortSpecForFolder Duplicate 'target-folder: name:' definition for the same name <123> ${ERR_SUFFIX}`)
	})
	it('should recognize unsupported order for by-metadata: (regular orders)', () => {
		const inputTxtArr: Array<string> = `
		< modified by-metadata:
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Sorting by metadata requires one of alphabetical, unicode or excel-base26 orders ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('< modified by-metadata:'))
	})
	it('should recognize unsupported order for by-metadata: (ui selected order)', () => {
		const inputTxtArr: Array<string> = `
		< ui selected by-metadata:
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Sorting by metadata requires one of alphabetical, unicode or excel-base26 orders ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('< ui selected by-metadata:'))
	})
	it('should reject superfluous unrecognized text case A', () => {
		const inputTxtArr: Array<string> = `
		sorting: standard, sorting: ui-selected
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Secondary sorting order contains unrecognized text: >>> ui-selected <<< ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('sorting: standard, sorting: ui-selected'))
	})
	it('should reject "sorting" as postfix (comment ignored)', () => {
		const inputTxtArr: Array<string> = `
		sorting: a-z, a-z sorting  // <- reject postfix notation
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Secondary sorting order contains unrecognized text: >>> sorting <<< ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('sorting: a-z, a-z sorting  // <- reject postfix notation'))
	})
	it('should reject "order-desc:" as postfix (colon is not needed)', () => {
		const inputTxtArr: Array<string> = `
		order-desc: true a-z order-desc: by-metadata:
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Primary sorting order contains unrecognized text: >>> : by-metadata: <<< ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('order-desc: true a-z order-desc: by-metadata:'))
	})
	it('should reject "order-asc:" as postfix (colon is not needed)', () => {
		const inputTxtArr: Array<string> = `
		order-desc: modified, a-z order-asc:
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Secondary sorting order contains unrecognized text: >>> : <<< ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('order-desc: modified, a-z order-asc:'))
	})
	it('should reject "order-asc:" as postfix (colon is not needed) - comment is involved', () => {
		const inputTxtArr: Array<string> = `
		order-desc: modified, a-z order-asc:   // Comment intentionally here, some spaces, some comma
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Secondary sorting order contains unrecognized text: >>> : <<< ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('order-desc: modified, a-z order-asc:   // Comment intentionally here, some spaces, some comma'))
	})
	it('should reject inconsistent prefix and postfix orders', () => {
		const inputTxtArr: Array<string> = `
		sorting: standard, order-asc: modified desc by-metadata: xyz // <-- and it is checked earlier than the by-metadata incompatible order
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Secondary sorting direction order-asc: and desc are contradicting ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('sorting: standard, order-asc: modified desc by-metadata: xyz // <-- and it is checked earlier than the by-metadata incompatible order'))
	})
	it('should reject unknown value extractor', () => {
		const inputTxtArr: Array<string> = `
		< a-z. by-metadata: created by using-extractor: date(mm/dd/YYYY)
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Primary sorting order contains unrecognized value extractor: >>> date(mm/dd/YYYY) <<< ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT('< a-z. by-metadata: created by using-extractor: date(mm/dd/YYYY)'))
	})
})

describe('SortingSpecProcessor with-metadata: ... matching:', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor(errorsLogger);
		errorsLogger.mockReset()
	});
	it('should support escaped special characters in the value', () => {
		const inputTxtArr: Array<string> = [
			'target-folder: /',
			'with-metadata: biblio status matching: value(a matching\\: \\(b\\) \\\\c)'
		]
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		const group = result?.sortSpecByPath!['/'].groups[0]
		expect(group?.type).toBe(CustomSortGroupType.HasMetadataField)
		expect(group?.withMetadataFieldName).toBe('biblio status')
		expect(group?.withMetadataMatcher!('a matching: (b) \\c')).toBe(true)
		expect(group?.withMetadataMatcher!('a')).toBe(false)
		expect(errorsLogger).not.toHaveBeenCalled()
	})
	it.each([
		// three dots in the value
		['with-metadata: status matching: value(wait...)', 'status', 'wait...'],
		['with-metadata: status matching: value(...wait)', 'status', '...wait'],
		['with-metadata: status matching: value(a...b...c)', 'status', 'a...b...c'],
		['with-metadata: status matching: value(...)', 'status', '...'],
		['with-metadata: status matching: value(./...)', 'status', './...'],
		['with-metadata: status matching: valueD(a...:b...)', 'status', 'a...'],
		// three dots in the metadata field name
		['with-metadata: my...field matching: value(a)', 'my...field', 'a'],
		['with-metadata: ... matching: value(a)', '...', 'a'],
	])('should not treat ... as a wildcard in >%s<', (line: string, field: string, value: string) => {
		const result = processor.parseSortSpecFromText(['target-folder: /', line], 'mock-folder', 'custom-name-note.md')
		const group = result?.sortSpecByPath!['/'].groups[0]
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(group?.type).toBe(CustomSortGroupType.HasMetadataField)
		expect(group?.withMetadataFieldName).toBe(field)
		expect(group?.withMetadataMatcher!(value)).toBe(true)
		expect(group?.withMetadataMatcher!('other')).toBe(false)
		expect(group?.exactPrefix).toBeUndefined()
		expect(group?.exactSuffix).toBeUndefined()
	})
	it.each([
		'with-metadata: my...field',
		'with-metadata: ...',
		'with-metadata: my...',
	])('should not treat ... as a wildcard in >%s< (no value matcher)', (line: string) => {
		const result = processor.parseSortSpecFromText(['target-folder: /', line], 'mock-folder', 'custom-name-note.md')
		const group = result?.sortSpecByPath!['/'].groups[0]
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(group?.type).toBe(CustomSortGroupType.HasMetadataField)
		expect(group?.withMetadataFieldName).toBe(line.substring('with-metadata: '.length))
		expect(group?.withMetadataMatcher).toBeUndefined()
	})
	it.each([
		['/:files with-metadata: f matching: value(w...)', {filesOnly: true}],
		['/: with-metadata: f matching: value(w...)', {filesOnly: true}],
		['/folders with-metadata: f matching: value(w...)', {foldersOnly: true}],
		['/! with-metadata: f matching: value(w...)', {priority: 1}],
		['/!! /:files with-metadata: f matching: value(w...)', {priority: 2, filesOnly: true}],
	])('should not treat ... as a wildcard when prefixes are used in >%s<', (line: string, expected: Partial<CustomSortGroup>) => {
		const result = processor.parseSortSpecFromText(['target-folder: /', line], 'mock-folder', 'custom-name-note.md')
		const group = result?.sortSpecByPath!['/'].groups[0]
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(group).toMatchObject({type: CustomSortGroupType.HasMetadataField, withMetadataFieldName: 'f', ...expected})
		expect(group?.withMetadataMatcher!('w...')).toBe(true)
		expect(group?.exactPrefix).toBeUndefined()
		expect(group?.exactSuffix).toBeUndefined()
	})
	it('should not treat ... as a wildcard in a combined group', () => {
		const inputTxtArr: Array<string> = [
			'target-folder: /',
			'/+ with-metadata: f matching: value(w...)',
			'/+ with-metadata: g matching: value(...)',
		]
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		const groups = result?.sortSpecByPath!['/'].groups
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(groups?.[0]).toMatchObject({type: CustomSortGroupType.HasMetadataField, withMetadataFieldName: 'f', combineWithIdx: 0})
		expect(groups?.[1]).toMatchObject({type: CustomSortGroupType.HasMetadataField, withMetadataFieldName: 'g', combineWithIdx: 0})
		expect(groups?.[0].withMetadataMatcher!('w...')).toBe(true)
		expect(groups?.[1].withMetadataMatcher!('...')).toBe(true)
	})
	it.each([
		['with-icon: my...icon', {type: CustomSortGroupType.HasIcon, iconName: 'my...icon'}],
		['with-icon: ...', {type: CustomSortGroupType.HasIcon, iconName: '...'}],
		['/:files with-icon: my...icon', {type: CustomSortGroupType.HasIcon, iconName: 'my...icon', filesOnly: true}],
		['bookmarked: ...', {type: CustomSortGroupType.BookmarkedOnly}],
		['/folders bookmarked: ...', {type: CustomSortGroupType.BookmarkedOnly, foldersOnly: true}],
	])('should not treat ... as a wildcard in other special syntax >%s<', (line: string, expected: Partial<CustomSortGroup>) => {
		const result = processor.parseSortSpecFromText(['target-folder: /', line], 'mock-folder', 'custom-name-note.md')
		const group = result?.sortSpecByPath!['/'].groups[0]
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(group).toMatchObject(expected)
		expect(group?.exactPrefix).toBeUndefined()
		expect(group?.exactSuffix).toBeUndefined()
	})
	it.each([
		// regression check: without the special syntax lexeme the ... is still a wildcard
		['with-metadata ...', {type: CustomSortGroupType.ExactPrefix, exactPrefix: 'with-metadata '}],
		['with-metadata...', {type: CustomSortGroupType.ExactPrefix, exactPrefix: 'with-metadata'}],
		['...with-metadata: status', {type: CustomSortGroupType.ExactSuffix, exactSuffix: 'with-metadata: status'}],
		['my with-metadata: ...', {type: CustomSortGroupType.ExactPrefix, exactPrefix: 'my with-metadata: '}],
		['with-icon...', {type: CustomSortGroupType.ExactPrefix, exactPrefix: 'with-icon'}],
		['bookmarked...', {type: CustomSortGroupType.ExactPrefix, exactPrefix: 'bookmarked'}],
		['/:files Chapter ...', {type: CustomSortGroupType.ExactPrefix, exactPrefix: 'Chapter ', filesOnly: true}],
	])('should still treat ... as a wildcard in >%s<', (line: string, expected: Partial<CustomSortGroup>) => {
		const result = processor.parseSortSpecFromText(['target-folder: /', line], 'mock-folder', 'custom-name-note.md')
		const group = result?.sortSpecByPath!['/'].groups[0]
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(group).toMatchObject(expected)
	})
	it.each([
		['with-metadata: f matching: value(a matching: b)', 'f', 'a matching: b'],
		['with-metadata: f matching: value(matching:)', 'f', 'matching:'],
		['with-metadata: f matching: valueE(x matching: y matching: z)', 'f', 'x matching: y matching: z'],
		['with-metadata: f matching: valueD(a matching\\: b:none)', 'f', 'a matching: b'],
		['/:files with-metadata: my field matching: value(a matching: b)', 'my field', 'a matching: b'],
	])('should treat only the first matching: as separator in >%s<', (line: string, field: string, value: string) => {
		const result = processor.parseSortSpecFromText(['target-folder: /', line], 'mock-folder', 'custom-name-note.md')
		const group = result?.sortSpecByPath!['/'].groups[0]
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(group?.type).toBe(CustomSortGroupType.HasMetadataField)
		expect(group?.withMetadataFieldName).toBe(field)
		expect(group?.withMetadataMatcher!(value)).toBe(true)
		expect(group?.withMetadataMatcher!('a')).toBe(false)
	})
	it.each([
		'with-metadata: status matching: not-empty-value',
		'/:files with-metadata: my status matching:   not-empty-value  ',
	])('should parse not-empty-value matcher in >%s<', (line: string) => {
		const result = processor.parseSortSpecFromText(['target-folder: /', line], 'mock-folder', 'custom-name-note.md')
		const group = result?.sortSpecByPath!['/'].groups[0]
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(group?.type).toBe(CustomSortGroupType.HasMetadataField)
		expect(group?.withMetadataMatcher!('a')).toBe(true)
		expect(group?.withMetadataMatcher!('')).toBe(false)
		expect(group?.withMetadataMatcher!(undefined)).toBe(false)
	})
	it.each([
		['with-metadata: tags matching: contains(urgent)', ['urgent', 'b'], ['b']],
		['with-metadata: tags matching: containsAny(urgent,later...)', ['later...'], ['later']],
		['/:files with-metadata: my tags matching: containsAll(a\\,b,c)', ['c', 'a,b'], ['a', 'b', 'c']],
		['with-metadata: tags matching: containsAnyD(a,b:b)', undefined, ['c']],
		['with-metadata: ratings matching: containsAllN(4, 5)', [5, 4, 3], [5]],
	])('should parse list matcher in >%s<', (line: string, matching: any, notMatching: any) => {
		const result = processor.parseSortSpecFromText(['target-folder: /', line], 'mock-folder', 'custom-name-note.md')
		const group = result?.sortSpecByPath!['/'].groups[0]
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(group?.type).toBe(CustomSortGroupType.HasMetadataField)
		expect(group?.withMetadataMatcher!(matching)).toBe(true)
		expect(group?.withMetadataMatcher!(notMatching)).toBe(false)
	})
	it('should parse the range matchers sample from PR #196', () => {
		const inputTxtArr: Array<string> = `
			target-folder: /
			separator top
			with-metadata: n n matching: range(,123)
			separator 123
			with-metadata: n n matching: range[123,456]
			separator 456
			with-metadata: n n matching: range(456,)
			separator end
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		const groups = result?.sortSpecByPath!['/'].groups
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(groups?.map((g) => g.type)).toEqual([
			CustomSortGroupType.ExactName,
			CustomSortGroupType.HasMetadataField,
			CustomSortGroupType.ExactName,
			CustomSortGroupType.HasMetadataField,
			CustomSortGroupType.ExactName,
			CustomSortGroupType.HasMetadataField,
			CustomSortGroupType.ExactName,
			CustomSortGroupType.Outsiders,  // implicitly added
		])
		const [below123, from123to456, above456] = [groups![1], groups![3], groups![5]]
		expect([below123, from123to456, above456].map((g) => g.withMetadataFieldName)).toEqual(['n n', 'n n', 'n n'])
		const matchedBy = (v: any) => [below123, from123to456, above456].map((g) => g.withMetadataMatcher!(v))
		expect(matchedBy(0)).toEqual([true, false, false])
		expect(matchedBy(123)).toEqual([false, true, false])
		expect(matchedBy(456)).toEqual([false, true, false])
		expect(matchedBy(457)).toEqual([false, false, true])
		expect(matchedBy(undefined)).toEqual([false, false, false])
	})
	it.each([
		['/:files with-metadata: f matching: rangeE[a\\,b, c\\]d]', 'c]d', 'c]e'],
		['with-metadata: f matching: range[wait...,wait...]', 'wait...', 'wait'],
		['with-metadata: f matching: rangeN[-5,5)', -5, 5],
		['with-metadata: f matching: rangeF(,0.5]', 0.5, 0.6],
	])('should parse range matcher in >%s<', (line: string, matching: any, notMatching: any) => {
		const result = processor.parseSortSpecFromText(['target-folder: /', line], 'mock-folder', 'custom-name-note.md')
		const group = result?.sortSpecByPath!['/'].groups[0]
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(group?.type).toBe(CustomSortGroupType.HasMetadataField)
		expect(group?.withMetadataMatcher!(matching)).toBe(true)
		expect(group?.withMetadataMatcher!(notMatching)).toBe(false)
	})
	it.each([
		'with-metadata: status matching: range[a,b] comment',
		'with-metadata: status matching: range[a,b,c]',
		'with-metadata: status matching: rangeN[-,1]',
		'with-metadata: status matching: rangen[1,2]',
		'with-metadata: status matching: not-empty-value x',
		'with-metadata: status matching: any-value',
		'with-metadata: tags matching: containsAny(a,)',
		'with-metadata: tags matching: containsAll()',
		'with-metadata: tags matching: containsD(a:)',
	])('should report error for range matcher >%s<', (line: string) => {
		const result = processor.parseSortSpecFromText(['target-folder: /', line], 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 28:UnrecognizedMetadataValueMatcher unrecognized or malformed metadata value matcher specification ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT(line))
	})
	it.each([
		'with-metadata: status matching: value(a',
		'with-metadata: status matching: value(x) matching: y',
		'with-metadata: status matching: matching: value(a)',
		'with-metadata: status matching: value(a) matching:',
		'with-metadata: status matching:',
		'with-metadata: status matching:   ',
		'with-metadata: status matching: valueD(a:)',
		'with-metadata: status matching: valueED(a:)',
	])('should report error for >%s<', (line: string) => {
		const result = processor.parseSortSpecFromText(['target-folder: /', line], 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 28:UnrecognizedMetadataValueMatcher unrecognized or malformed metadata value matcher specification ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT(line))
	})
})

const txtInputTargetFolderCCC: string = `
target-folder: CCC
`

describe('SortingSpecProcessor advanced error detection', () => {
	it('should retain state of duplicates detection in the instance', () => {
		let processor: SortingSpecProcessor = new SortingSpecProcessor(errorsLogger);
		errorsLogger.mockReset()
		const inputTxtArr: Array<string> = txtInputTargetFolderCCC.split('\n')
		const result1 = processor.parseSortSpecFromText(inputTxtArr, 'another-mock-folder', 'sortspec.md')
		const result2 = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result1).not.toBeNull()
		expect(result2).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(1)
		expect(errorsLogger).toHaveBeenCalledWith(`${ERR_PREFIX} 2:DuplicateSortSpecForSameFolder Duplicate sorting spec for folder CCC ${ERR_SUFFIX}`)
	})
})

describe('convertPlainStringSortingGroupSpecToArraySpec', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor();
	});
	it.each([
		'with-metadata: f matching: value(wait...)',
		'with-metadata: f matching: value(...)',
		'with-metadata: my...field',
		'with-metadata: a...b...c',
		'with-metadata: ...',
		'with-icon: my...icon',
		'bookmarked: ...',
		'bookmarked:...',
	])('should not split special syntax >%s< on three dots', (s: string) => {
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([s])
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(`  ${s}  `)).toEqual([s])
	})
	it.each([
		['with-metadata ...', ['with-metadata ', '...']],
		['...with-metadata: f', ['...', 'with-metadata: f']],
		['a with-icon: ...', ['a with-icon: ', '...']],
	])('should split >%s< on three dots, not starting with special syntax', (s: string, expected: Array<string>) => {
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual(expected)
	})
	it('should recognize infix', () => {
		const s = 'Advanced adv...ed, etc. and so on'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'Advanced adv', '...', 'ed, etc. and so on'
		])
	})
	it('should recognize suffix', () => {
		const s = 'Advanced... '
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'Advanced', '...'
		])
	})
	it('should recognize prefix', () => {
		const s = ' ...tion. !!!'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'...', 'tion. !!!'
		])
	})
	it('should recognize four dots escaper - variant 0', () => {
		const s = './...'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'.', '...'
		])
	})
	it('should recognize four dots escaper - variant 1', () => {
		const s = '../...'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'..', '...'
		])
	})
	it('should recognize four dots escaper - variant 2', () => {
		const s = './...Some'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'.', '...', 'Some'
		])
	})
	it('should recognize four dots escaper - variant 3', () => {
		const s = 'Some./...'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'Some.','...'
		])
	})
	it('should recognize four dots escaper - variant 3a', () => {
		const s = 'Some./.....'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'Some./..','...'
		])
	})
	it('should recognize four dots escaper - variant 3b', () => {
		const s = 'Some./.....X'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'Some.','...', '..X'
		])
	})
	it('should recognize four dots escaper - variant 4', () => {
		const s = 'Some./...Some'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'Some.','...', 'Some'
		])
	})
	it('should recognize four dots escaper - tricky variant 4', () => {
		const s = 'Some./... haha ...Some'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'Some.','...', ' haha ...Some'
		])
	})
	it('should recognize four dots escaper - tricky variant 5', () => {
		const s = 'S.../..'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'S','...', '/..'
		])
	})
	it('should NOT recognize four dots escaper - tricky variant 1', () => {
		const s = 'Some... haha ./...Some'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'Some','...', ' haha ./...Some'
		])
	})
	it('should NOT recognize four dots escaper - tricky variant 2', () => {
		const s = 'Some... haha .../...Some'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'Some', '...', ' haha .../...Some'
		])
	})
	it('should NOT recognize four dots escaper - tricky variant 3', () => {
		const s = '.../...'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'...', '/...'
		])
	})
	it('should recognize some edge case', () => {
		const s = 'Edge...... ... ..... ... eee?'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'Edge', '...', '... ... ..... ... eee?'
		])
	})
	it('should recognize some other edge case', () => {
		const s = 'Edge... ... ... ..... ... eee?'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'Edge', '...', ' ... ... ..... ... eee?'
		])
	})
	it('should recognize another edge case', () => {
		const s = '...Edge ... ... ... ..... ... eee? ...'
		expect(processor.convertPlainStringSortingGroupSpecToArraySpec(s)).toEqual([
			'...', 'Edge ... ... ... ..... ... eee? ...'
		])
	})
	it('should recognize yet another edge case', () => {
		const s = '. .. ... ...'
		const result = processor.convertPlainStringSortingGroupSpecToArraySpec(s)
		expect(result).toEqual([
			'. .. ... ', '...' // Edge case -> splitting here is neutral, syntax error should be raised later on
		])
	})
	it('should recognize tricky edge case', () => {
		const s = '... ...'
		const result = processor.convertPlainStringSortingGroupSpecToArraySpec(s)
		expect(result).toEqual([
			'...', ' ...' // Edge case -> splitting here is neutral, syntax error should be raised later on
		])
	})
	it('should recognize a variant of tricky edge case', () => {
		const s = '......'
		const result = processor.convertPlainStringSortingGroupSpecToArraySpec(s)
		expect(result).toEqual([
			'...', '...' // Edge case -> splitting here is neutral, syntax error should be raised later on
		])
	})
	it('edge case behavior', () => {
		const s = '    ...... ..........    '
		const result = processor.convertPlainStringSortingGroupSpecToArraySpec(s)
		expect(result).toEqual([
			'...', '... ..........' // Edge case -> splitting here is neutral, syntax error should be raised later on
		])
	})
	it('intentional edge case parsing', () => {
		const s = ' Abc......def..........ghi '
		const result = processor.convertPlainStringSortingGroupSpecToArraySpec(s)
		expect(result).toEqual([
			'Abc', '...', '...def..........ghi' // Edge case -> splitting here is neutral, syntax error should be raised later on
		])
	})
	it.each([
		' ... ',
		'... ',
		' ...'
	])('should not split >%s< and only trim', (s: string) => {
		const result = processor.convertPlainStringSortingGroupSpecToArraySpec(s)
		expect(result).toEqual([s.trim()])
	})
})

describe('escapeRegexUnsafeCharacters', () => {
	it.each([
		['^', '\\^'],
		['...', '\\.\\.\\.'],
		[' \\ ', ' \\\\ '],
		['^$.-+[]{}()|\\*?=!', '\\^\\$\\.\\-\\+\\[\\]\\{\\}\\(\\)\\|\\\\\\*\\?\\=\\!'],
		['^Chapter \\.d+ -', '\\^Chapter \\\\\\.d\\+ \\-']
	])('should correctly escape >%s< to >%s<', (s: string, ss: string) => {
		// const UnsafeRegexChars: string = '^$.-+[]{}()|\\*?=!';
		const result = escapeRegexUnsafeCharacters(s)
		expect(result).toBe(ss);
	})
})

describe('detectSortingSymbols', () => {
	it.each([
		['', false],
		['d+', false],
		['\\d +', false],
		['\\ d +', false],
		['\\D+', true], [' \\D+ ', true],
		['\\.D+', true], [' \\.D+ ', true],
		['\\-D+', true], [' \\-D+ ', true],
		['\\r+', true], [' \\r+ ', true],
		['\\.r+', true], [' \\.r+ ', true],
		['\\-r+', true], [' \\-r+ ', true],
		['\\d+abcd\\d+efgh', true],
		['\\d+\\.D+\\-d+\\R+\\.r+\\-R+ \\d+', true]
	])('should correctly detect in >%s< (%s) sorting regex symbols', (s: string, b: boolean) => {
		const result = detectSortingSymbols(s)
		expect(result).toBe(b)
	})
})

describe('hasMoreThanOneSortingSymbol', () => {
	it.each([
		['', false],
		[' d+', false],
		['\\d +', false],
		['\\ d +', false],
		[' \\D+', false], [' \\D+ \\R+ ', true],
		[' \\.D+', false], ['\\.D+ \\.R+', true],
		[' \\-D+ ', false], [' \\-D+\\-R+', true],
		['\\r+', false], [' \\r+ \\D+ ', true],
		['\\.r+', false], ['ab\\.r+de\\.D+fg', true],
		['\\-r+', false], ['--\\-r+--\\-D+++', true],
		['\\d+abcd\\d+efgh', true],
		['\\R+abcd\\.R+efgh', true],
		['\\R+abcd\\[dd-Mmm-yyyy]', true],
		['\\d+\\.D+\\-d+\\R+\\.r+\\-R+ \\d+', true]
	])('should correctly detect in >%s< (%s) sorting regex symbols', (s: string, b: boolean) => {
		const result = hasMoreThanOneSortingSymbol(s)
		expect(result).toBe(b)
	})
})

describe('extractSortingSymbol', () => {
	it.each([
		['', null],
		['d+', null],
		[' \\d +', null],
		[' [0-9]', null],
		['\\ d +', null],
		[' \\d+', '\\d+'],
		['--\\.D+\\d+', '\\.D+'],
		['wdwqwqe\\d+\\.D+\\-d+\\R+\\.r+\\-R+ \\d+', '\\d+']
	])('should correctly extract from >%s< the numeric sorting symbol (%s)', (s: string, ss: string) => {
		const result = extractSortingSymbol(s)
		expect(result).toBe(ss)
	})
})

describe('convertPlainStringWithNumericSortingSymbolToRegex', () => {
	it.each([
		    // Advanced numeric symbols
		[' \\d+ ', /  *(\d+) /i],
		['Chapter \\D+:', /Chapter  *(\d+):/i],
		['Section \\.D+ of', /Section  *(\d+(?:\.\d+)*) of/i],
		['Part\\-D+:', /Part *(\d+(?:-\d+)*):/i],
		['Lorem ipsum\\r+:', /Lorem ipsum *([MDCLXVI]+):/i],
		['\\.r+', / *([MDCLXVI]+(?:\.[MDCLXVI]+)*)/i],
		['\\-r+:Lorem', / *([MDCLXVI]+(?:-[MDCLXVI]+)*):Lorem/i],
			// Simple regex
		['\\d-\\[0-9];-)', /\d\-[0-9];\-\)/i],
		['[0-9]\\d[0-9]', /\[0\-9\]\d\[0\-9\]/i],
		['\\[0-9]', /[0-9]/i],
		['[0-9] \\d', /\[0\-9\] \d/i],
		['  \\dd  ', /  \dd  /i],
		['  \\d\\d   \\[0-9]  ', /  \d\d   [0-9]  /i],
		['  \\d 123 \\[0-9]  ', /  \d 123 [0-9]  /i],
			// Advanced numeric symbols in connection with simple regex
		['\\dLorem ipsum\\r+:', /\dLorem ipsum *([MDCLXVI]+):/i],
		['W\\dLorem ipsum\\r+:', /W\dLorem ipsum *([MDCLXVI]+):/i],
		['Lorem \\d\\r+\\dipsum:', /Lorem \d *([MDCLXVI]+)\dipsum:/i],
		['Lorem \\d\\D+\\dipsum:', /Lorem \d *(\d+)\dipsum:/i],
			// Edge case to act as spec - actually the three dots ... should never reach conversion to regex
		['% \\.d+\\d...', /%  *(\d+(?:\.\d+)*)\d\.\.\./i],
		['% ...[0-9]\\d+', /% \.\.\.\[0\-9\] *(\d+)/i],
		['% Chapter\\R+\\d... page', /% Chapter *([MDCLXVI]+)\d\.\.\. page/i],
		['% Section ...[0-9]\\-r+page', /% Section \.\.\.\[0\-9\] *([MDCLXVI]+(?:-[MDCLXVI]+)*)page/i],
		    // Edge and error cases, behavior covered by tests to act as specification of the engine here
		    //   even if at run-time the error checking prevents some such expressions
		['abc\\d+efg\\d+hij', /abc *(\d+)efg/i], // Double advanced numerical sorting symbol, error case
		['--\\.D+\\d+', /\-\- *(\d+(?:\.\d+)*)\d\+/i],  // Two advanced numerical symbols
	])('should correctly extract from >%s< the numeric sorting symbol (%s)', (s: string, regex: RegExp) => {
		const result = convertPlainStringToRegex(s, RegexpUsedAs.InUnitTest)
		expect(result?.regexpSpec.regex).toEqual(regex)
		// No need to examine prefix and suffix fields of result, they are secondary and derived from the returned regexp
	})
	it('should not process string not containing numeric sorting symbol nor regex', () => {
		const input1 = 'abc'
		const input2 = '[0-9]'
		const result1 = convertPlainStringToRegex(input1, RegexpUsedAs.InUnitTest)
		const result2 = convertPlainStringToRegex(input2, RegexpUsedAs.InUnitTest)
		expect(result1).toBeNull()
		expect(result2).toBeNull()
	})
	it('should correctly include regex token for string begin', () => {
		const input1 = 'Part\\-D+:'
		const input2 = '\\dPart'
		const result1 = convertPlainStringToRegex(input1, RegexpUsedAs.Prefix)
		const result2 = convertPlainStringToRegex(input2, RegexpUsedAs.Prefix)
		expect(result1?.regexpSpec.regex).toEqual(/^Part *(\d+(?:-\d+)*):/i)
		expect(result2?.regexpSpec.regex).toEqual(/^\dPart/i)
	})
	it('should correctly include regex token for string end', () => {
		const input1 = 'Part\\-D+:'
		const input2 = ' \\[0-9]\\-D+'
		const input3 = ' \\l\\[0-9]\\-D+'
		const result1 = convertPlainStringToRegex(input1, RegexpUsedAs.Suffix)
		const result2 = convertPlainStringToRegex(input2, RegexpUsedAs.Suffix)
		const result3 = convertPlainStringToRegex(input3, RegexpUsedAs.Suffix)
		expect(result1?.regexpSpec.regex).toEqual(/Part *(\d+(?:-\d+)*):$/i)
		expect(result2?.regexpSpec.regex).toEqual(/ [0-9] *(\d+(?:-\d+)*)$/i)
		expect(result3?.regexpSpec.regex).toEqual(/ \p{Ll}[0-9] *(\d+(?:-\d+)*)$/u)
	})
	it('should correctly include regex token for string begin and end', () => {
		const input1 = 'Part\\.D+:'
		const input2 = ' \\d \\[0-9] '
		const input3 = ' \\d \\[0-9] \\C'
		const result1 = convertPlainStringToRegex(input1, RegexpUsedAs.FullMatch)
		const result2 = convertPlainStringToRegex(input2, RegexpUsedAs.FullMatch)
		const result3 = convertPlainStringToRegex(input3, RegexpUsedAs.FullMatch)
		expect(result1?.regexpSpec.regex).toEqual(/^Part *(\d+(?:\.\d+)*):$/i)
		expect(result2?.regexpSpec.regex).toEqual(/^ \d [0-9] $/i)
		expect(result3?.regexpSpec.regex).toEqual(/^ \d [0-9] [\p{Lu}\p{Lt}]$/u)
	})
})

describe('SortingSpecProcessor by-metadata: ... default()', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor(errorsLogger);
		errorsLogger.mockReset()
	});
	const parsePrimaryAndSecondary = (orderSpecLine: string) => {
		const inputTxtArr: Array<string> = [
			'target-folder: /',
			orderSpecLine
		]
		processor = new SortingSpecProcessor(errorsLogger);  // a fresh one, to allow multiple parsing in a test
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		const spec = result?.sortSpecByPath!['/']
		return {primary: spec?.defaultSorting, secondary: spec?.defaultSecondarySorting}
	}
	it.each([
		['< a-z by-metadata: priority default(5)', 'priority', '5'],
		['< a-z by-metadata: biblio status default(to read)', 'biblio status', 'to read'],
		['< a-z by-metadata: priority default(  5 )  ', 'priority', '  5 '],
		['< a-z by-metadata: priority    default(5)', 'priority', '5'],
		['< a-z by-metadata: default(5)', undefined, '5'],
		['< a-z by-metadata: priority default(a\\)b\\\\c\\d)', 'priority', 'a)b\\cd'],
		['< a-z by-metadata: priority default(using-extractor: x)', 'priority', 'using-extractor: x'],
		['< a-z by-metadata: priority default(default(x\\))', 'priority', 'default(x)'],
		['< a-z by-metadata: priority default(5) // a comment', 'priority', '5'],
		['< a-z by-metadata: mydefault(5)', 'mydefault(5)', undefined],
		['< a-z by-metadata: priority default (5)', 'priority default (5)', undefined],
		['< a-z by-metadata: priority', 'priority', undefined],
		['< a-z by-metadata: my default value default(x)', 'my default value', 'x'],
		['< a-z by-metadata: a\tdefault(x)', 'a', 'x'],
	])('should parse >%s< as metadata >%s< with default >%s<', (orderSpecLine: string, expectedName: string|undefined, expectedDefault: string|undefined) => {
		const {primary} = parsePrimaryAndSecondary(orderSpecLine)
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(primary?.order).toBe(CustomSortOrder.byMetadataFieldAlphabetical)
		expect(primary?.byMetadata).toBe(expectedName)
		expect(primary?.metadataDefaultValue).toBe(expectedDefault)
	})
	it('should support default value together with the value extractor', () => {
		const {primary} = parsePrimaryAndSecondary('> a-z by-metadata: created on using-extractor: date(dd/mm/yyyy) default(01/01/2000)')
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(primary).toEqual({
			order: CustomSortOrder.byMetadataFieldAlphabeticalReverse,
			byMetadata: 'created on',
			metadataValueExtractor: _unitTests.extractorFnForDate_ddmmyyyy,
			metadataDefaultValue: '01/01/2000'
		})
	})
	it('should support default value with the value extractor and no metadata name', () => {
		const {primary} = parsePrimaryAndSecondary('> a-z by-metadata: using-extractor: date(dd/mm/yyyy) default(01/01/2000)')
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(primary?.byMetadata).toBe('')
		expect(primary?.metadataValueExtractor).toBe(_unitTests.extractorFnForDate_ddmmyyyy)
		expect(primary?.metadataDefaultValue).toBe('01/01/2000')
	})
	it('should support default value at primary and secondary sorting level independently', () => {
		const {primary, secondary} = parsePrimaryAndSecondary('< a-z by-metadata: priority default(5), > true a-z by-metadata: title')
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(primary?.metadataDefaultValue).toBe('5')
		expect(secondary).toEqual({
			order: CustomSortOrder.byMetadataFieldTrueAlphabeticalReverse,
			byMetadata: 'title',
		})
		const {primary: primary2, secondary: secondary2} = parsePrimaryAndSecondary('< a-z by-metadata: priority, > true a-z by-metadata: title default(zzz)')
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(primary2?.metadataDefaultValue).toBeUndefined()
		expect(secondary2?.byMetadata).toBe('title')
		expect(secondary2?.metadataDefaultValue).toBe('zzz')
	})
	it('should support default value in the sorting order of a group', () => {
		const inputTxtArr: Array<string> = [
			'target-folder: /',
			'/:files ...',
			'  > a-z by-metadata: priority default(5)'
		]
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(result?.sortSpecByPath!['/'].groups[0].sorting).toEqual({
			order: CustomSortOrder.byMetadataFieldAlphabeticalReverse,
			byMetadata: 'priority',
			metadataDefaultValue: '5'
		})
	})
	const MALFORMED_DEFAULT = 'malformed default value'
	const UNRECOGNIZED_TEXT = 'unrecognized text'
	const UNRECOGNIZED_EXTRACTOR = 'unrecognized value extractor'
	it.each([
		['< a-z by-metadata: priority default()', 'Primary', MALFORMED_DEFAULT, 'default()'],
		['< a-z by-metadata: priority default(5', 'Primary', MALFORMED_DEFAULT, 'default(5'],
		['< a-z by-metadata: priority default(5\\)', 'Primary', MALFORMED_DEFAULT, 'default(5\\)'],
		['< a-z by-metadata: priority default(5) x', 'Primary', UNRECOGNIZED_TEXT, 'x'],
		['< a-z by-metadata: priority default(5)), < a-z', 'Primary', UNRECOGNIZED_TEXT, ')'],
		['< a-z, < a-z by-metadata: default(', 'Secondary', MALFORMED_DEFAULT, 'default('],
		['< a-z by-metadata: priority default(5) default(6)', 'Primary', UNRECOGNIZED_TEXT, 'default(6)'],
		// The natural order is enforced: the default value goes after the value extractor
		['< a-z by-metadata: created default(01/01/2000) using-extractor: date(dd/mm/yyyy)', 'Primary', UNRECOGNIZED_TEXT, 'using-extractor: date(dd/mm/yyyy)'],
		// Text after the value extractor is not ignored
		['< a-z by-metadata: created using-extractor: date(dd/mm/yyyy) xyz', 'Primary', UNRECOGNIZED_TEXT, 'xyz'],
		['< a-z by-metadata: created using-extractor: date(dd/mm/yyyy) xyz default(5)', 'Primary', UNRECOGNIZED_TEXT, 'xyz default(5)'],
		['< a-z by-metadata: created using-extractor: date(dd/mm/yyyy) default(5', 'Primary', MALFORMED_DEFAULT, 'default(5'],
		['< a-z by-metadata: created using-extractor: default(5)', 'Primary', UNRECOGNIZED_EXTRACTOR, 'default(5)'],
		['< a-z by-metadata: created using-extractor:', 'Primary', UNRECOGNIZED_EXTRACTOR, ''],
	])('should reject >%s<', (orderSpecLine: string, level: string, problem: string, reportedSpec: string) => {
		const inputTxtArr: Array<string> = [
			'target-folder: /',
			orderSpecLine
		]
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue ${level} sorting order contains ${problem}: >>> ${reportedSpec} <<< ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT(orderSpecLine))
	})
	it('should reject default value applied to a not-by-metadata sorting order', () => {
		const inputTxtArr: Array<string> = [
			'target-folder: /',
			'< a-z default(5)'
		]
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Primary sorting order contains unrecognized text: >>> default(5) <<< ${ERR_SUFFIX_IN_LINE(2)}`)
	})
	it('should reject default value with an order not supported by by-metadata:', () => {
		const inputTxtArr: Array<string> = [
			'target-folder: /',
			'< modified by-metadata: priority default(5)'
		]
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Sorting by metadata requires one of alphabetical, unicode or excel-base26 orders ${ERR_SUFFIX_IN_LINE(2)}`)
	})
})

describe('SortingSpecProcessor cascading value providers (nested order lines)', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor(errorsLogger);
		errorsLogger.mockReset()
	});
	const parse = (inputTxtArr: Array<string>) =>
		processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')?.sortSpecByPath!['/']
	it('should parse a cascade of the folder-level order (example from the docs)', () => {
		const spec = parse([
			'target-folder: /',
			'< a-z by-metadata: title-override, > modified',
			'  < by-metadata: alt-title',
			'    default(zzz)'
		])
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(spec?.defaultSorting).toEqual({
			order: CustomSortOrder.byMetadataFieldAlphabetical,
			byMetadata: 'title-override',
			cascade: [{
				order: CustomSortOrder.byMetadataFieldAlphabetical,
				byMetadata: 'alt-title'
			}, {
				order: CustomSortOrder.byMetadataFieldAlphabetical,
				metadataDefaultValue: 'zzz',
				defaultValueOnly: true
			}]
		})
		expect(spec?.defaultSecondarySorting).toEqual({
			order: CustomSortOrder.byModifiedTimeReverse
		})
	})
	it('should parse a cascade of the group-level orders, primary and secondary independently', () => {
		const spec = parse([
			'target-folder: /',
			'/:files',
			'  < a-z by-metadata: m1, > true a-z by-metadata: m2',
			'   < a-z, > true a-z by-metadata: m2b using-extractor: date(dd/mm/yyyy)',
			'        , default(x)',
			'/folders',
			'  > a-z'
		])
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(spec?.groups[0].sorting).toEqual({
			order: CustomSortOrder.byMetadataFieldAlphabetical,
			byMetadata: 'm1',
			cascade: [{
				order: CustomSortOrder.alphabetical
			}]
		})
		expect(spec?.groups[0].secondarySorting).toEqual({
			order: CustomSortOrder.byMetadataFieldTrueAlphabeticalReverse,
			byMetadata: 'm2',
			cascade: [{
				order: CustomSortOrder.byMetadataFieldTrueAlphabeticalReverse,
				byMetadata: 'm2b',
				metadataValueExtractor: _unitTests.extractorFnForDate_ddmmyyyy
			}, {
				order: CustomSortOrder.byMetadataFieldTrueAlphabeticalReverse,
				metadataDefaultValue: 'x',
				defaultValueOnly: true
			}]
		})
		expect(spec?.groups[1].sorting).toEqual({
			order: CustomSortOrder.alphabeticalReverse
		})
	})
	it('should allow empty lines and comments in the cascade', () => {
		const spec = parse([
			'target-folder: /',
			'< a-z by-metadata: m1',
			'',
			'// a comment',
			' < by-metadata: m2 // another comment'
		])
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(spec?.defaultSorting?.cascade).toEqual([{
			order: CustomSortOrder.byMetadataFieldAlphabetical,
			byMetadata: 'm2'
		}])
	})
	it.each([
		// the order name and direction are optional (inherited), yet if specified, they have to be the same as of the cascaded order
		['> a-z by-metadata: m1', ' > a-z by-metadata: m2', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, byMetadata: 'm2'}],
		['> a-z by-metadata: m1', ' order-desc: a-z by-metadata: m2', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, byMetadata: 'm2'}],
		['> a-z by-metadata: m1', ' sorting: a-z by-metadata: m2', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, byMetadata: 'm2'}],
		['> a-z by-metadata: m1', ' sorting: by-metadata: m2', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, byMetadata: 'm2'}],
		['> a-z by-metadata: m1', ' sorting: a-z desc by-metadata: m2', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, byMetadata: 'm2'}],
		['> a-z by-metadata: m1', ' > by-metadata: m2', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, byMetadata: 'm2'}],
		['> a-z by-metadata: m1', ' > a-z. by-metadata: m2', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, byMetadata: 'm2'}],
		['order-asc: true a-z by-metadata: m1', ' < by-metadata: Smith\\, John default(a\\,b)', {order: CustomSortOrder.byMetadataFieldTrueAlphabetical, byMetadata: 'Smith, John', metadataDefaultValue: 'a,b'}],
		['< vsc-unicode by-metadata: m1', ' < by-metadata:', {order: CustomSortOrder.byMetadataFieldVscUnicode, byMetadata: undefined}],
		// the title: the order tells if with the file extension or not
		['> a-z by-metadata: m1', ' > a-z', {order: CustomSortOrder.alphabeticalReverse}],
		['> a-z by-metadata: m1', ' > a-z.', {order: CustomSortOrder.alphabeticalReverseWithFileExt}],
		['> a-z by-metadata: m1', ' sorting: a-z.', {order: CustomSortOrder.alphabeticalReverseWithFileExt}],
		['< vsc-unicode-natural by-metadata: m1', ' < vsc-unicode-natural', {order: CustomSortOrder.vscUnicodeNatural}],
		['< excel-base26 by-metadata: m1', ' sorting: excel-base26', {order: CustomSortOrder.excelBase26}],
		// the default(...) alone, with or without the order name and direction
		['> a-z by-metadata: m1', ' default(5)', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, metadataDefaultValue: '5', defaultValueOnly: true}],
		['> a-z by-metadata: m1', ' > default(5)', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, metadataDefaultValue: '5', defaultValueOnly: true}],
		['> a-z by-metadata: m1', ' > a-z default(5)', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, metadataDefaultValue: '5', defaultValueOnly: true}],
		['> a-z by-metadata: m1', ' default(5\\, 6) // comment', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, metadataDefaultValue: '5, 6', defaultValueOnly: true}],
	])('should parse order line >%s< with cascade step >%s<', (orderLine: string, stepLine: string, expectedStep: CustomSort) => {
		const spec = parse([
			'target-folder: /',
			orderLine,
			stepLine
		])
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(spec?.defaultSorting?.cascade).toEqual([expectedStep])
	})
	it('should support a cascade with indentation growing by a single space', () => {
		const spec = parse([
			'target-folder: /',
			'/:files',
			' < a-z by-metadata: m1',
			'  < by-metadata: m2',
			'   < by-metadata: m3',
			'    < a-z'
		])
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(spec?.groups[0].sorting?.cascade?.map((step) => step.byMetadata ?? step.order)).toEqual(['m2', 'm3', CustomSortOrder.alphabetical])
	})
	it('should end the cascade at a sorting group line', () => {
		const spec = parse([
			'target-folder: /',
			'< a-z by-metadata: m1',
			'/:files',
			'  > a-z by-metadata: m2',
		])
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(spec?.defaultSorting?.cascade).toBeUndefined()
		expect(spec?.groups[0].sorting).toEqual({order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, byMetadata: 'm2'})
	})
	it('should treat a line starting with , as exact name of a group outside of a cascade (backward compatibility)', () => {
		const spec = parse([
			'target-folder: /',
			'/:files',
			', a file name with leading comma',
			'default(x) file name'
		])
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(spec?.groups.map((group) => group.exactText)).toEqual([undefined, ', a file name with leading comma', 'default(x) file name'])
	})
	const NOT_NESTED = 'CascadeStepNotNested Cascade step has to be nested (indented) deeper than the preceding line of the cascade'
	const NEVER_USED = 'sorting order cascade step would never be used, the previous step always provides a value (the title or default(...))'
	const NOT_SAME = 'sorting order cascade step has to specify the same order and direction as the cascaded order'
	it.each([
		// the indentation
		[['< a-z by-metadata: m1', '  < by-metadata: m2', '  default(zzz)'], 4, `29:${NOT_NESTED}`],
		[['< a-z by-metadata: m1', '  < by-metadata: m2', ' < by-metadata: m3'], 4, `29:${NOT_NESTED}`],
		[['/:files', '  < a-z by-metadata: m1', '    < by-metadata: m2', '    default(zzz)'], 5, `29:${NOT_NESTED}`],
		[['/:files', '  < a-z by-metadata: m1', '    < by-metadata: m2', '   < by-metadata: m3'], 5, `29:${NOT_NESTED}`],
		[['/:files', '  < a-z by-metadata: m1', '  , < by-metadata: m2'], 4, `29:${NOT_NESTED}`],
		[['/:files', '  < a-z by-metadata: m1', '  default(zzz)'], 4, `29:${NOT_NESTED}`],
		// what can be cascaded
		[['< modified', '  < a-z'], 3, '7:InvalidAttributeValue Primary sorting order cannot be cascaded, only the by-metadata: or by-sorting-symbol sorting can'],
		[['< a-z', '  < a-z by-metadata: m1'], 3, '7:InvalidAttributeValue Primary sorting order cannot be cascaded, only the by-metadata: or by-sorting-symbol sorting can'],
		[['< a-z by-metadata: m1, < modified', '  , < modified'], 3, '7:InvalidAttributeValue Secondary sorting order cannot be cascaded, only the by-metadata: or by-sorting-symbol sorting can'],
		[['< a-z by-metadata: m1', '  , < a-z'], 3, '7:InvalidAttributeValue Secondary sorting order cannot be cascaded, the order line doesn\'t specify it'],
		[['< a-z by-metadata: m1', '  < a-z, < a-z'], 3, '7:InvalidAttributeValue Secondary sorting order cannot be cascaded, the order line doesn\'t specify it'],
		// the steps which are never used
		[['< a-z by-metadata: m1', '  < a-z', '    < by-metadata: m2'], 4, `7:InvalidAttributeValue Primary ${NEVER_USED}`],
		[['< a-z by-metadata: m1', '  default(5)', '    default(6)'], 4, `7:InvalidAttributeValue Primary ${NEVER_USED}`],
		[['< a-z by-metadata: m1 default(5)', '  < by-metadata: m2'], 3, `7:InvalidAttributeValue Primary ${NEVER_USED}`],
		[['< a-z by-metadata: m1', '  < by-metadata: m2 default(5)', '    < a-z'], 4, `7:InvalidAttributeValue Primary ${NEVER_USED}`],
		[['< a-z, < a-z by-metadata: m1', '  , default(5)', '    , < a-z'], 4, `7:InvalidAttributeValue Secondary ${NEVER_USED}`],
		// the same order and direction
		[['< a-z by-metadata: m1', '  > by-metadata: m2'], 3, `7:InvalidAttributeValue Primary ${NOT_SAME}`],
		[['< a-z by-metadata: m1', '  < true a-z by-metadata: m2'], 3, `7:InvalidAttributeValue Primary ${NOT_SAME}`],
		[['< a-z by-metadata: m1', '  order-desc: a-z'], 3, `7:InvalidAttributeValue Primary ${NOT_SAME}`],
		[['< a-z by-metadata: m1', '  < vsc-unicode'], 3, `7:InvalidAttributeValue Primary ${NOT_SAME}`],
		[['< a-z by-metadata: m1', '  > a-z default(5)'], 3, `7:InvalidAttributeValue Primary ${NOT_SAME}`],
		[['< a-z, > a-z by-metadata: m1', '  , asc default(5)'], 3, `7:InvalidAttributeValue Secondary sorting order contains unrecognized text: >>> asc default(5) <<<`],
		[['< a-z, > a-z by-metadata: m1', '  , a-z asc default(5)'], 3, `7:InvalidAttributeValue Secondary ${NOT_SAME}`],
		// malformed steps
		[['< a-z by-metadata: m1', '  ,'], 3, '7:InvalidAttributeValue Cascade step doesn\'t specify any value to cascade to'],
		[['< a-z by-metadata: m1', '  default(5'], 3, '7:InvalidAttributeValue Primary sorting order contains malformed default value: >>> default(5 <<<'],
		[['< a-z by-metadata: m1', '  default(5) x'], 3, '7:InvalidAttributeValue Primary sorting order contains unrecognized text: >>> x <<<'],
		[['< a-z by-metadata: m1', '  < a-z x'], 3, '7:InvalidAttributeValue Primary sorting order contains unrecognized text: >>> x <<<'],
	])('should reject %j at line %s', (lines: Array<string>, lineNo: number, problem: string) => {
		const result = processor.parseSortSpecFromText(['target-folder: /', ...lines], 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1, `${ERR_PREFIX} ${problem} ${ERR_SUFFIX_IN_LINE(lineNo)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT(lines[lineNo - 2]))
	})
})

describe('SortingSpecProcessor cascading value providers - context of the order line', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor(errorsLogger);
		errorsLogger.mockReset()
	});
	it('should treat an indented order line right after a folder-level order line as its cascade step, not as an order of the group above', () => {
		const result = processor.parseSortSpecFromText([
			'target-folder: /',
			'/:files',
			'< a-z by-metadata: m1',
			'  < a-z'
		], 'mock-folder', 'custom-name-note.md')
		expect(errorsLogger).not.toHaveBeenCalled()
		const spec = result?.sortSpecByPath!['/']
		expect(spec?.defaultSorting?.cascade).toEqual([{order: CustomSortOrder.alphabetical}])
		expect(spec?.groups[0].sorting).toBeUndefined()
	})
	it('should report an indented order line right after a not cascadable folder-level order line (before: the order of the group above)', () => {
		const result = processor.parseSortSpecFromText([
			'target-folder: /',
			'/:files',
			'< modified',
			'  < a-z'
		], 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Primary sorting order cannot be cascaded, only the by-metadata: or by-sorting-symbol sorting can ${ERR_SUFFIX_IN_LINE(4)}`)
	})
	it('should keep the cascades of subsequent sections separate', () => {
		const result = processor.parseSortSpecFromText([
			'target-folder: A',
			'< a-z by-metadata: m1',
			'  < by-metadata: m2',
			'target-folder: B',
			'> a-z by-metadata: m3',
			'  > a-z',
		], 'mock-folder', 'custom-name-note.md')
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(result?.sortSpecByPath!['A'].defaultSorting).toEqual({
			order: CustomSortOrder.byMetadataFieldAlphabetical,
			byMetadata: 'm1',
			cascade: [{order: CustomSortOrder.byMetadataFieldAlphabetical, byMetadata: 'm2'}]
		})
		expect(result?.sortSpecByPath!['B'].defaultSorting).toEqual({
			order: CustomSortOrder.byMetadataFieldAlphabeticalReverse,
			byMetadata: 'm3',
			cascade: [{order: CustomSortOrder.alphabeticalReverse}]
		})
	})
	it('should end the cascade at the target-folder: line', () => {
		const result = processor.parseSortSpecFromText([
			'target-folder: A',
			'< a-z by-metadata: m1',
			'target-folder: B',
			'  < a-z'
		], 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 4:DanglingOrderAttr Nested (indented) attribute requires prior sorting group definition ${ERR_SUFFIX_IN_LINE(4)}`)
	})
	it('should treat a line starting with , after the target-folder: line as exact name of a group', () => {
		const result = processor.parseSortSpecFromText([
			'target-folder: A',
			'< a-z by-metadata: m1',
			'target-folder: B',
			'  , x',
		], 'mock-folder', 'custom-name-note.md')
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(result?.sortSpecByPath!['B'].groups[0].exactText).toBe(', x')
	})
})

describe('SortingSpecProcessor by-sorting-symbol', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor(errorsLogger);
		errorsLogger.mockReset()
	});
	const parse = (inputTxtArr: Array<string>) =>
		processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')?.sortSpecByPath!['/']
	it.each([
		['> a-z by-sorting-symbol', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, bySortingSymbol: true, sortingSymbolWithFileExt: false}],
		['< a-z. by-sorting-symbol', {order: CustomSortOrder.byMetadataFieldAlphabetical, bySortingSymbol: true, sortingSymbolWithFileExt: true}],
		['sorting: a-z desc by-sorting-symbol', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, bySortingSymbol: true, sortingSymbolWithFileExt: false}],
		['order-asc: true a-z by-sorting-symbol // comment', {order: CustomSortOrder.byMetadataFieldTrueAlphabetical, bySortingSymbol: true, sortingSymbolWithFileExt: false}],
		['< vsc-unicode-natural by-sorting-symbol', {order: CustomSortOrder.byMetadataFieldVscUnicodeNatural, bySortingSymbol: true, sortingSymbolWithFileExt: true}],
		['> excel-base26 by-sorting-symbol', {order: CustomSortOrder.byMetadataFieldExcelBase26Reverse, bySortingSymbol: true, sortingSymbolWithFileExt: false}],
	])('should parse >%s<', (orderLine: string, expected: CustomSort) => {
		const spec = parse(['target-folder: /', orderLine])
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(spec?.defaultSorting).toEqual(expected)
	})
	it('should parse by-sorting-symbol at the secondary level', () => {
		const spec = parse(['target-folder: /', '< modified, > a-z by-sorting-symbol'])
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(spec?.defaultSecondarySorting).toEqual({order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, bySortingSymbol: true, sortingSymbolWithFileExt: false})
	})
	it('should parse the cascade from by-sorting-symbol to by-metadata: in combined groups', () => {
		const spec = parse([
			'target-folder: /',
			'  /+ ... \\[Mmm-dd-yyyy]',
			'  /+ \\[dd-Mmm-yyyy] ...',
			'  /+ with-metadata: timestamp',
			'     > a-z by-sorting-symbol',
			'       > by-metadata: timestamp using-extractor: date(dd/mm/yyyy)',
			'         > a-z',
		])
		expect(errorsLogger).not.toHaveBeenCalled()
		const expected: CustomSort = {
			order: CustomSortOrder.byMetadataFieldAlphabeticalReverse,
			bySortingSymbol: true,
			sortingSymbolWithFileExt: false,
			cascade: [{
				order: CustomSortOrder.byMetadataFieldAlphabeticalReverse,
				byMetadata: 'timestamp',
				metadataValueExtractor: _unitTests.extractorFnForDate_ddmmyyyy
			}, {
				order: CustomSortOrder.alphabeticalReverse
			}]
		}
		expect(spec?.groups[0].sorting).toEqual(expected)
		expect(spec?.groups[1].sorting).toBe(spec?.groups[2].sorting)
		expect(spec?.groups[0].sorting).toBe(spec?.groups[2].sorting)
	})
	it.each([
		['  > by-sorting-symbol', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, bySortingSymbol: true, sortingSymbolWithFileExt: false}],
		['  sorting: by-sorting-symbol', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, bySortingSymbol: true, sortingSymbolWithFileExt: false}],
		['  > a-z by-sorting-symbol', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, bySortingSymbol: true, sortingSymbolWithFileExt: false}],
		['  > a-z. by-sorting-symbol', {order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, bySortingSymbol: true, sortingSymbolWithFileExt: true}],
	])('should parse >%s< as a cascade step of by-metadata:, followed by a next step', (stepLine: string, expectedStep: CustomSort) => {
		const spec = parse(['target-folder: /', '> a-z by-metadata: m1', stepLine, '    default(x)'])
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(spec?.defaultSorting?.cascade).toEqual([
			expectedStep,
			{order: CustomSortOrder.byMetadataFieldAlphabeticalReverse, metadataDefaultValue: 'x', defaultValueOnly: true}
		])
	})
	it.each([
		[['< modified by-sorting-symbol'], 2, 'Sorting by sorting symbol requires one of alphabetical, unicode or excel-base26 orders'],
		[['< a-z by-sorting-symbol default(5)'], 2, 'Primary sorting order contains unrecognized text: >>> default(5) <<<'],
		[['< a-z by-sorting-symbol using-extractor: date(dd/mm/yyyy)'], 2, 'Primary sorting order contains unrecognized text: >>> using-extractor: date(dd/mm/yyyy) <<<'],
		[['< a-z by-sorting-symbol x'], 2, 'Primary sorting order contains unrecognized text: >>> x <<<'],
		[['< a-z by-metadata: m1', '  > by-sorting-symbol'], 3, 'Primary sorting order cascade step has to specify the same order and direction as the cascaded order'],
		[['< a-z by-sorting-symbol', '  < true a-z by-metadata: m1'], 3, 'Primary sorting order cascade step has to specify the same order and direction as the cascaded order'],
		[['< a-z by-sorting-symbol', '  < a-z', '    < by-sorting-symbol'], 4, 'Primary sorting order cascade step would never be used, the previous step always provides a value (the title or default(...))'],
	])('should reject %j at line %s', (lines: Array<string>, lineNo: number, problem: string) => {
		const result = processor.parseSortSpecFromText(['target-folder: /', ...lines], 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1, `${ERR_PREFIX} 7:InvalidAttributeValue ${problem} ${ERR_SUFFIX_IN_LINE(lineNo)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT(lines[lineNo - 2]))
	})
})

describe('SortingSpecProcessor by-metadata: with unicode orders', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor(errorsLogger);
		errorsLogger.mockReset()
	});
	it.each([
		['< vsc-unicode by-metadata: status', CustomSortOrder.byMetadataFieldVscUnicode],
		['> vsc-unicode by-metadata: status', CustomSortOrder.byMetadataFieldVscUnicodeReverse],
		['< unicode-charcode by-metadata: status', CustomSortOrder.byMetadataFieldVscUnicode],
		['> unicode-charcode by-metadata: status', CustomSortOrder.byMetadataFieldVscUnicodeReverse],
		['order-asc: vsc-unicode by-metadata: status', CustomSortOrder.byMetadataFieldVscUnicode],
		['order-desc: unicode-charcode by-metadata: status', CustomSortOrder.byMetadataFieldVscUnicodeReverse],
		['< vsc-unicode-natural by-metadata: status', CustomSortOrder.byMetadataFieldVscUnicodeNatural],
		['> vsc-unicode-natural by-metadata: status', CustomSortOrder.byMetadataFieldVscUnicodeNaturalReverse],
		['< unicode-charcode-natural by-metadata: status', CustomSortOrder.byMetadataFieldVscUnicodeNatural],
		['> unicode-charcode-natural by-metadata: status', CustomSortOrder.byMetadataFieldVscUnicodeNaturalReverse],
	])('should recognize >%s<', (orderSpecLine: string, expectedOrder: CustomSortOrder) => {
		const inputTxtArr: Array<string> = [
			'target-folder: /',
			orderSpecLine
		]
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(result?.sortSpecByPath!['/'].defaultSorting).toEqual({
			order: expectedOrder,
			byMetadata: 'status'
		})
	})
	it('should support the unicode orders at both levels of a group, with the default value and the value extractor', () => {
		const inputTxtArr: Array<string> = [
			'target-folder: /',
			'/:files ...',
			'  < vsc-unicode by-metadata: status default(new), > vsc-unicode-natural by-metadata: created using-extractor: date(dd/mm/yyyy) default(01/01/2000)'
		]
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(errorsLogger).not.toHaveBeenCalled()
		const group = result?.sortSpecByPath!['/'].groups[0]
		expect(group?.sorting).toEqual({
			order: CustomSortOrder.byMetadataFieldVscUnicode,
			byMetadata: 'status',
			metadataDefaultValue: 'new'
		})
		expect(group?.secondarySorting).toEqual({
			order: CustomSortOrder.byMetadataFieldVscUnicodeNaturalReverse,
			byMetadata: 'created',
			metadataValueExtractor: _unitTests.extractorFnForDate_ddmmyyyy,
			metadataDefaultValue: '01/01/2000'
		})
	})
	it.each([
		'< modified by-metadata: status',
		'< files-first by-metadata: status',
		'< by-bookmarks-order by-metadata: status',
		'< standard by-metadata: status',
	])('should still reject not supported order in >%s<', (orderSpecLine: string) => {
		const inputTxtArr: Array<string> = [
			'target-folder: /',
			orderSpecLine
		]
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Sorting by metadata requires one of alphabetical, unicode or excel-base26 orders ${ERR_SUFFIX_IN_LINE(2)}`)
	})
})

describe('SortingSpecProcessor excel-base26 order', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor(errorsLogger);
		errorsLogger.mockReset()
	});
	it.each([
		['< excel-base26', {order: CustomSortOrder.excelBase26}],
		['> excel-base26', {order: CustomSortOrder.excelBase26Reverse}],
		['order-asc: excel-base26', {order: CustomSortOrder.excelBase26}],
		['order-desc: Excel-Base26', {order: CustomSortOrder.excelBase26Reverse}],
		['< excel-base26 by-metadata: column', {order: CustomSortOrder.byMetadataFieldExcelBase26, byMetadata: 'column'}],
		['> excel-base26 by-metadata: column default(zzz)', {order: CustomSortOrder.byMetadataFieldExcelBase26Reverse, byMetadata: 'column', metadataDefaultValue: 'zzz'}],
	])('should recognize >%s<', (orderSpecLine: string, expected: object) => {
		const inputTxtArr: Array<string> = [
			'target-folder: /',
			orderSpecLine
		]
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(result?.sortSpecByPath!['/'].defaultSorting).toEqual(expected)
	})
	it('should support excel-base26 at both levels of a group', () => {
		const inputTxtArr: Array<string> = [
			'target-folder: /',
			'/:files ...',
			'  > excel-base26, < excel-base26 by-metadata: column'
		]
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(errorsLogger).not.toHaveBeenCalled()
		const group = result?.sortSpecByPath!['/'].groups[0]
		expect(group?.sorting).toEqual({order: CustomSortOrder.excelBase26Reverse})
		expect(group?.secondarySorting).toEqual({order: CustomSortOrder.byMetadataFieldExcelBase26, byMetadata: 'column'})
	})
	it('should reject a text directly after excel-base26', () => {
		const inputTxtArr: Array<string> = [
			'target-folder: /',
			'< excel-base26x'
		]
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Primary sorting order contains unrecognized text: >>> x <<< ${ERR_SUFFIX_IN_LINE(2)}`)
	})
})

describe('SortingSpecProcessor by-metadata: ... default() with escaped comma', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor(errorsLogger);
		errorsLogger.mockReset()
	});
	const parse = (orderSpecLines: Array<string>) => {
		return processor.parseSortSpecFromText(['target-folder: /', ...orderSpecLines], 'mock-folder', 'custom-name-note.md')
	}
	it.each([
		['< a-z by-metadata: author default(Smith\\, John)', 'Smith, John'],
		['< a-z by-metadata: author default(a\\,b\\,c)', 'a,b,c'],
		['< a-z by-metadata: author default(\\,)', ','],
		['< a-z by-metadata: author default(a\\, )', 'a, '],
		['< a-z by-metadata: author default(a\\\\\\,b)', 'a\\,b'],   // escaped \ followed by escaped ,
	])('should not split sorting levels on escaped comma in >%s<', (orderSpecLine: string, expectedDefault: string) => {
		const result = parse([orderSpecLine])
		expect(errorsLogger).not.toHaveBeenCalled()
		const spec = result?.sortSpecByPath!['/']
		expect(spec?.defaultSorting).toEqual({
			order: CustomSortOrder.byMetadataFieldAlphabetical,
			byMetadata: 'author',
			metadataDefaultValue: expectedDefault
		})
		expect(spec?.defaultSecondarySorting).toBeUndefined()
	})
	it('should support escaped comma in default values at both sorting levels', () => {
		const result = parse(['< a-z by-metadata: author default(Smith\\, John), > true a-z by-metadata: city default(Paris\\, France)'])
		expect(errorsLogger).not.toHaveBeenCalled()
		const spec = result?.sortSpecByPath!['/']
		expect(spec?.defaultSorting).toEqual({
			order: CustomSortOrder.byMetadataFieldAlphabetical,
			byMetadata: 'author',
			metadataDefaultValue: 'Smith, John'
		})
		expect(spec?.defaultSecondarySorting).toEqual({
			order: CustomSortOrder.byMetadataFieldTrueAlphabeticalReverse,
			byMetadata: 'city',
			metadataDefaultValue: 'Paris, France'
		})
	})
	it('should support escaped comma in the default value in the sorting order of a group, with the value extractor', () => {
		const result = parse([
			'/:files ...',
			'  > a-z by-metadata: author default(Smith\\, John), < a-z by-metadata: created using-extractor: date(dd/mm/yyyy) default(01/01/2000)'
		])
		expect(errorsLogger).not.toHaveBeenCalled()
		const group = result?.sortSpecByPath!['/'].groups[0]
		expect(group?.sorting?.metadataDefaultValue).toBe('Smith, John')
		expect(group?.secondarySorting).toEqual({
			order: CustomSortOrder.byMetadataFieldAlphabetical,
			byMetadata: 'created',
			metadataValueExtractor: _unitTests.extractorFnForDate_ddmmyyyy,
			metadataDefaultValue: '01/01/2000'
		})
	})
	it('should split sorting levels on comma preceded by escaped backslash', () => {
		// The \\ is an escaped \ hence the following , is a not escaped separator of sorting levels
		const result = parse(['< a-z by-metadata: path\\\\, > a-z'])
		expect(errorsLogger).not.toHaveBeenCalled()
		const spec = result?.sortSpecByPath!['/']
		expect(spec?.defaultSorting).toEqual({
			order: CustomSortOrder.byMetadataFieldAlphabetical,
			byMetadata: 'path\\'  // the escaped \ is unescaped in the metadata name
		})
		expect(spec?.defaultSecondarySorting).toEqual({
			order: CustomSortOrder.alphabeticalReverse
		})
	})
	it('should split sorting levels on not escaped comma in the default value', () => {
		const orderSpecLine = '< a-z by-metadata: author default(Smith, John)'
		const result = parse([orderSpecLine])
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenCalledTimes(2)
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Primary sorting order contains malformed default value: >>> default(Smith <<< ${ERR_SUFFIX_IN_LINE(2)}`)
		expect(errorsLogger).toHaveBeenNthCalledWith(2, ERR_LINE_TXT(orderSpecLine))
	})
	it('should not split sorting levels on escaped comma outside of the default value', () => {
		const orderSpecLine = '< a-z\\, > a-z'
		const result = parse([orderSpecLine])
		expect(result).toBeNull()
		expect(errorsLogger).toHaveBeenNthCalledWith(1,
			`${ERR_PREFIX} 7:InvalidAttributeValue Primary sorting order contains unrecognized text: >>> \\, > a-z <<< ${ERR_SUFFIX_IN_LINE(2)}`)
	})
})

describe('SortingSpecProcessor - escaped characters in metadata names', () => {
	let processor: SortingSpecProcessor;
	beforeEach(() => {
		processor = new SortingSpecProcessor(errorsLogger);
		errorsLogger.mockReset()
	});
	const parse = (orderSpecLines: Array<string>) => {
		return processor.parseSortSpecFromText(['target-folder: /', ...orderSpecLines], 'mock-folder', 'custom-name-note.md')
	}
	it.each([
		['< a-z by-metadata: Smith\\, John', 'Smith, John'],
		['< a-z by-metadata: C:\\\\notes', 'C:\\notes'],
		['< a-z by-metadata: a\\)b', 'a)b'],
		['< a-z by-metadata: a\\bc', 'abc'],                        // escaping of other characters is optional
		['< a-z by-metadata: my status', 'my status'],             // no escape characters - unchanged
		['< a-z by-metadata: my\\ default(x)', 'my default(x)'],   // escaped space - the default( is part of the name
	])('by-metadata: should unescape the metadata name in >%s<', (orderSpecLine: string, expectedName: string) => {
		const result = parse([orderSpecLine])
		expect(errorsLogger).not.toHaveBeenCalled()
		expect(result?.sortSpecByPath!['/'].defaultSorting?.byMetadata).toBe(expectedName)
	})
	it('by-metadata: should unescape the metadata name together with the value extractor and the default value', () => {
		const result = parse(['< a-z by-metadata: Smith\\, John using-extractor: date(dd/mm/yyyy) default(01/01/2000), > a-z by-metadata: a\\\\b default(x\\, y)'])
		expect(errorsLogger).not.toHaveBeenCalled()
		const spec = result?.sortSpecByPath!['/']
		expect(spec?.defaultSorting).toEqual({
			order: CustomSortOrder.byMetadataFieldAlphabetical,
			byMetadata: 'Smith, John',
			metadataValueExtractor: _unitTests.extractorFnForDate_ddmmyyyy,
			metadataDefaultValue: '01/01/2000'
		})
		expect(spec?.defaultSecondarySorting).toEqual({
			order: CustomSortOrder.byMetadataFieldAlphabeticalReverse,
			byMetadata: 'a\\b',
			metadataDefaultValue: 'x, y'
		})
	})
	it.each([
		['with-metadata: Smith\\, John', 'Smith, John'],
		['with-metadata: C:\\\\notes', 'C:\\notes'],
		['with-metadata: a\\bc', 'abc'],
		['with-metadata: my status', 'my status'],
		['with-metadata: Smith\\, John matching: value(x)', 'Smith, John'],
		['with-metadata: C:\\\\notes matching: value(C:\\\\notes)', 'C:\\notes'],
	])('with-metadata: should unescape the metadata name in >%s<', (groupSpecLine: string, expectedName: string) => {
		const result = parse([groupSpecLine])
		expect(errorsLogger).not.toHaveBeenCalled()
		const group = result?.sortSpecByPath!['/'].groups[0]
		expect(group?.type).toBe(CustomSortGroupType.HasMetadataField)
		expect(group?.withMetadataFieldName).toBe(expectedName)
	})
	it('with-metadata: the matcher value is unescaped independently of the metadata name', () => {
		const result = parse(['with-metadata: a\\\\b matching: value(c\\)d)'])
		expect(errorsLogger).not.toHaveBeenCalled()
		const group = result?.sortSpecByPath!['/'].groups[0]
		expect(group?.withMetadataFieldName).toBe('a\\b')
		expect(group?.withMetadataMatcher!('c)d')).toBe(true)
		expect(group?.withMetadataMatcher!('c\\)d')).toBe(false)
	})
})

describe('generic date sorting symbols in titles', () => {
	it.each([
		// Historical formats in any letter case, including the previously crashing lowercase month names and weeks
		['\\[YYYY-MM-DD]', /^ *(\d{4}-[0-3]*[0-9]-[0-3]*[0-9])$/i, Date_yyyy_mm_dd_NormalizerFn],
		['\\[dd-mmm-yyyy]', /^ *([0-3]*[0-9]-(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-\d{4})$/i, Date_dd_Mmm_yyyy_NormalizerFn],
		['\\[MMM-DD-YYYY]', /^ *((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-[0-3]*[0-9]-\d{4})$/i, Date_Mmm_dd_yyyy_NormalizerFn],
		['\\[yyyy-wwwiso]', /^ *(\d{4}-W[0-5]*[0-9][-+]?)$/i, Date_yyyy_WwwISO_NormalizerFn],
		['\\[YYYY-WWW]', /^ *(\d{4}-W[0-5]*[0-9][-+]?)$/i, Date_yyyy_Www_NormalizerFn],
		['\\[yyyy-www (mm-dd)]', /^ *(\d{4}-W[0-5]*[0-9] \([0-3]*[0-9]-[0-3]*[0-9]\))$/i, Date_yyyy_Www_mm_dd_NormalizerFn],
	])('>%s< should become %s with the historical normalizer', (s: string, regex: RegExp, normalizerFn: any) => {
		const result = convertPlainStringToRegex(s, RegexpUsedAs.FullMatch)
		expect(result?.regexpSpec.regex).toEqual(regex)
		expect(result?.regexpSpec.normalizerFn).toBe(normalizerFn)
	})
	it.each([
		['Log \\[dd.mm.yyyy]', /^Log  *([0-3]*[0-9]\.[0-3]*[0-9]\.\d{4})$/i, 'Log 15.03.2024', '2024-03-15//'],
		['\\[yyyy_mm_dd] notes', /^ *(\d{4}_[0-3]*[0-9]_[0-3]*[0-9]) notes$/i, '2024_03_15 notes', '2024-03-15//'],
		['\\[Mmm dd yyyy]', /^ *((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) [0-3]*[0-9] \d{4})$/i, 'mar 15 2024', '2024-03-15//'],
		['\\[dd.mm.yy]', /^ *([0-3]*[0-9]\.[0-3]*[0-9]\.\d{2})$/i, '15.03.24', '2024-03-15//'],
		['\\[yymmdd] - x', /^ *(\d{2}\d{2}\d{2}) \- x$/i, '240315 - x', '2024-03-15//'],
		['\\[yymmdd]-x', /^ *(\d{2}\d{2}\d{2})\-x$/i, '991231-x', '1999-12-31//'],
		['\\[YYYYMMDD]', /^ *(\d{4}\d{2}\d{2})$/i, '20240315', '2024-03-15//'],
		['\\[ddMmmyy]', /^ *(\d{2}(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\d{2})$/i, '15Mar24', '2024-03-15//'],
	])('>%s< should become %s and normalize >%s< to >%s<', (s: string, regex: RegExp, title: string, normalized: string) => {
		const result = convertPlainStringToRegex(s, RegexpUsedAs.FullMatch)
		expect(result?.regexpSpec.regex).toEqual(regex)
		const match = result?.regexpSpec.regex.exec(title)
		expect(match).toBeTruthy()
		expect(result?.regexpSpec.normalizerFn!(match![1])).toBe(normalized)
		expect(result?.containsAdvancedRegex).toBeTruthy()
	})
	it('should not match yymmdd as part of longer sequence of digits in title', () => {
		const result = convertPlainStringToRegex('\\[yymmdd] note', RegexpUsedAs.FullMatch)
		expect(result?.regexpSpec.regex.test('20240315 note')).toBe(false)
		expect(result?.regexpSpec.regex.test('240315 note')).toBe(true)
	})
	it.each([
		['\\[dd.mm.yyyy]', true],
		['\\[yymmdd]', true],
		['\\[YYMMDD]', true],
		['\\[dd mm yyyy]', true],
		['\\[dd/mm/yy]', true],
		['\\[dd.mm-yyyy]', false],  // mixed separators
		['\\[dd.mmyyyy]', false],   // partially separated
		['\\[dd-dd-yyyy]', false],
		['\\[mm-yyyy-dd]', false],
		['\\[dd:mm:yyyy]', false],
		['[dd-mm-yyyy]', false],    // no leading backslash
	])('>%s< should be detected as sorting symbol: %s', (s: string, detected: boolean) => {
		expect(detectSortingSymbols(s)).toBe(detected)
	})
	it('should detect two date sorting symbols', () => {
		expect(hasMoreThanOneSortingSymbol('\\[yymmdd] and \\[dd.mm.yyyy]')).toBe(true)
		expect(extractSortingSymbol('abc \\[DD.MM.YYYY] \\d+')).toBe('\\[DD.MM.YYYY]')
	})
	it('should parse a sorting spec with new date formats', () => {
		const processor = new SortingSpecProcessor()
		const inputTxtArr: Array<string> = `
			/:files \\[yymmdd] ...
			    > a-z
			/:files ... \\[dd.mm.yyyy]
			/:files \\[Mmm dd yyyy] notes
		`.replace(/\t/gi, '').split('\n')
		const result = processor.parseSortSpecFromText(inputTxtArr, 'mock-folder', 'custom-name-note.md')
		const groups = result?.sortSpecByPath?.['mock-folder']?.groups!
		expect(groups[0].regexPrefix?.regex).toEqual(/^ *(\d{2}\d{2}\d{2}) /i)
		expect(groups[1].regexSuffix?.regex).toEqual(/  *([0-3]*[0-9]\.[0-3]*[0-9]\.\d{4})$/i)
		expect(groups[2].regexPrefix?.regex).toEqual(/^ *((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) [0-3]*[0-9] \d{4}) notes$/i)
	})
})
