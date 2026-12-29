import {
	CachedMetadata,
	MetadataCache,
	Pos, TAbstractFile,
	TFile,
	TFolder,
	Vault
} from 'obsidian';
import {
	CollatorCompare,
	DEFAULT_FOLDER_CTIME,
	ExcelBase26Compare,
	DEFAULT_FOLDER_MTIME,
	determineFolderDatesIfNeeded,
	determineSortingGroup,
	EQUAL_OR_UNCOMPARABLE,
	FolderItemForSorting,
	getComparator,
	getSorterFnFor,
	matchGroupRegex,
	ProcessingContext,
	sorterByBookmarkOrder,
	sorterByFolderCDate,
	sorterByFolderMDate,
	sorterByMetadataField,
	SorterFn,
	SortingLevelId
} from '../../custom-sort/custom-sort';
import {
	_unitTests
} from '../../custom-sort/custom-sort'
import {
	CustomSort,
	CustomSortGroupType,
	CustomSortOrder,
	CustomSortSpec,
	RegExpSpec
} from '../../custom-sort/custom-sort-types';
import {
	CompoundDashNumberNormalizerFn,
	CompoundDotRomanNumberNormalizerFn,
	SortingSpecProcessor
} from "../../custom-sort/sorting-spec-processor";
import {
	BookmarksPluginInterface
} from "../../utils/BookmarksCorePluginSignature";
import {
	ObsidianIconFolder_PluginInstance,
	ObsidianIconFolderPlugin_Data
} from "../../utils/ObsidianIconFolderPluginSignature";
import {
	tryParseAsMDataMatcherSpec
} from "../../custom-sort/mdata-matchers";
import {
	CustomSortPluginAPI
} from "../../custom-sort-plugin";
import {
	MOCK_TIMESTAMP,
	mockTFile,
	mockTFolder,
	mockTFolderWithChildren
} from "../mocks";
import {
	_unitTests as extractorsUnitTests,
	MDataExtractor
} from "../../custom-sort/mdata-extractors";

const MockedLoc: Pos = {
	start: {col:0,offset:0,line:0},
	end: {col:0,offset:0,line:0}
}

describe('determineSortingGroup', () => {
	describe('CustomSortGroupType.ExactHeadAndTail', () => {
		it('should correctly recognize head and tail', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactHeadAndTail,
					exactPrefix: 'Ref',
					exactSuffix: 'ces'
				}]
			}

			// when
			const result: FolderItemForSorting = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
		})
		it('should not allow overlap of head and tail', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 444, MOCK_TIMESTAMP + 555, MOCK_TIMESTAMP + 666);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactHeadAndTail,
					exactPrefix: 'Referen',
					exactSuffix: 'rences'
				}]
			}

			// when
			const result: FolderItemForSorting = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 1, // This indicates the last+1 idx (no match)
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 555,
				mtime: MOCK_TIMESTAMP + 666,
				path: 'Some parent folder/References.md'
			});
		})
		it('should not allow overlap of head and tail, when simple regexp in head', () => {
			// given
			const file: TFile = mockTFile('Part123:-icle', 'md', 444, MOCK_TIMESTAMP + 555, MOCK_TIMESTAMP + 666);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['Some parent folder'],
				groups: [{
					type: CustomSortGroupType.ExactHeadAndTail,
					regexPrefix: {
						regex: /^Part\d\d\d:/i
					},
					exactSuffix: ':-icle'
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 1, // This indicates the last+1 idx (no match)
				isFolder: false,
				sortString: "Part123:-icle",
				sortStringWithExt: "Part123:-icle.md",
				ctime: MOCK_TIMESTAMP + 555,
				mtime: MOCK_TIMESTAMP + 666,
				path: 'Some parent folder/Part123:-icle.md'
			});
		})
		it('should not allow overlap of head and tail, when advanced regexp in head', () => {
			// given
			const file: TFile = mockTFile('Part123:-icle', 'md', 444, MOCK_TIMESTAMP + 555, MOCK_TIMESTAMP + 666);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['Some parent folder'],
				groups: [{
					type: CustomSortGroupType.ExactHeadAndTail,
					regexPrefix: {
						regex: /^Part *(\d+(?:-\d+)*):/i,
						normalizerFn: CompoundDashNumberNormalizerFn
					},
					exactSuffix: ':-icle'
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 1, // This indicates the last+1 idx
				isFolder: false,
				sortString: "Part123:-icle",
				sortStringWithExt: "Part123:-icle.md",
				ctime: MOCK_TIMESTAMP + 555,
				mtime: MOCK_TIMESTAMP + 666,
				path: 'Some parent folder/Part123:-icle.md'
			});
		})
		it('should match head and tail, when simple regexp in head', () => {
			// given
			const file: TFile = mockTFile('Part123:-icle', 'md', 444, MOCK_TIMESTAMP + 555, MOCK_TIMESTAMP + 666);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['Some parent folder'],
				groups: [{
					type: CustomSortGroupType.ExactHeadAndTail,
					regexPrefix: {
						regex: /^Part\d\d\d:/i,
						normalizerFn: CompoundDashNumberNormalizerFn
					},
					exactSuffix: '-icle'
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0, // Matched!
				isFolder: false,
				sortString: "Part123:-icle",
				sortStringWithExt: "Part123:-icle.md",
				ctime: MOCK_TIMESTAMP + 555,
				mtime: MOCK_TIMESTAMP + 666,
				path: 'Some parent folder/Part123:-icle.md'
			});
		})
		it('should match head and tail, when advanced regexp in head', () => {
			// given
			const file: TFile = mockTFile('Part123:-icle', 'md', 444, MOCK_TIMESTAMP + 555, MOCK_TIMESTAMP + 666);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['Some parent folder'],
				groups: [{
					type: CustomSortGroupType.ExactHeadAndTail,
					regexPrefix: {
						regex: /^Part *(\d+(?:-\d+)*):/i,
						normalizerFn: CompoundDashNumberNormalizerFn
					},
					exactSuffix: '-icle'
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0, // Matched!
				isFolder: false,
				sortString: "00000123////Part123:-icle",
				sortStringWithExt: "00000123////Part123:-icle.md",
				ctime: MOCK_TIMESTAMP + 555,
				mtime: MOCK_TIMESTAMP + 666,
				path: 'Some parent folder/Part123:-icle.md'
			});
		})
		it('should not allow overlap of head and tail, when regexp in tail', () => {
			// given
			const file: TFile = mockTFile('Part:123-icle', 'md', 444, MOCK_TIMESTAMP + 555, MOCK_TIMESTAMP + 666);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['Some parent folder'],
				groups: [{
					type: CustomSortGroupType.ExactHeadAndTail,
					exactPrefix: 'Part:',
					regexSuffix: {
						regex: /: *(\d+(?:-\d+)*)-icle$/i,
						normalizerFn: CompoundDashNumberNormalizerFn
					}
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 1, // This indicates the last+1 idx
				isFolder: false,
				sortString: "Part:123-icle",
				sortStringWithExt: "Part:123-icle.md",
				ctime: MOCK_TIMESTAMP + 555,
				mtime: MOCK_TIMESTAMP + 666,
				path: 'Some parent folder/Part:123-icle.md'
			});
		});
		it('should match head and tail, when simple regexp in head and tail', () => {
			// given
			const file: TFile = mockTFile('Part:123-icle', 'md', 444, MOCK_TIMESTAMP + 555, MOCK_TIMESTAMP + 666);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['Some parent folder'],
				groups: [{
					type: CustomSortGroupType.ExactHeadAndTail,
					regexPrefix: {
						regex: /^Part:\d/i
					},
					regexSuffix: {
						regex: /\d-icle$/i
					}
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0, // Matched!
				isFolder: false,
				sortString: "Part:123-icle",
				sortStringWithExt: "Part:123-icle.md",
				ctime: MOCK_TIMESTAMP + 555,
				mtime: MOCK_TIMESTAMP + 666,
				path: 'Some parent folder/Part:123-icle.md'
			});
		});
		it('should match head and tail, when simple regexp in head and and mixed in tail', () => {
			// given
			const file: TFile = mockTFile('Part:1 1-23.456-icle', 'md', 444, MOCK_TIMESTAMP + 555, MOCK_TIMESTAMP + 666);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['Some parent folder'],
				groups: [{
					type: CustomSortGroupType.ExactHeadAndTail,
					regexPrefix: {
						regex: /^Part:\d/i
					},
					regexSuffix: {
						regex: / *(\d+(?:-\d+)*).\d\d\d-icle$/i,
						normalizerFn: CompoundDashNumberNormalizerFn
					}
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0, // Matched!
				isFolder: false,
				sortString: "00000001|00000023////Part:1 1-23.456-icle",
				sortStringWithExt: "00000001|00000023////Part:1 1-23.456-icle.md",
				ctime: MOCK_TIMESTAMP + 555,
				mtime: MOCK_TIMESTAMP + 666,
				path: 'Some parent folder/Part:1 1-23.456-icle.md'
			});
		});
		it('should match head and tail, when advanced regexp in tail', () => {
			// given
			const file: TFile = mockTFile('Part:123-icle', 'md', 444, MOCK_TIMESTAMP + 555, MOCK_TIMESTAMP + 666);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['Some parent folder'],
				groups: [{
					type: CustomSortGroupType.ExactHeadAndTail,
					exactPrefix: 'Part',
					regexSuffix: {
						regex: /: *(\d+(?:-\d+)*)-icle$/i,
						normalizerFn: CompoundDashNumberNormalizerFn
					}
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0, // Matched!
				isFolder: false,
				sortString: "00000123////Part:123-icle",
				sortStringWithExt: "00000123////Part:123-icle.md",
				ctime: MOCK_TIMESTAMP + 555,
				mtime: MOCK_TIMESTAMP + 666,
				path: 'Some parent folder/Part:123-icle.md'
			});
		});
		it('should match head and tail, when advanced regexp in both, head and tail', () => {
			// given
			const file: TFile = mockTFile('Part 555-6 123-icle', 'md', 444, MOCK_TIMESTAMP + 555, MOCK_TIMESTAMP + 666);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['Some parent folder'],
				groups: [{
					type: CustomSortGroupType.ExactHeadAndTail,
					regexPrefix: {
						regex: /^Part *(\d+(?:-\d+)*)/i,
						normalizerFn: CompoundDashNumberNormalizerFn
					},
					regexSuffix: {
						regex: / *(\d+(?:-\d+)*)-icle$/i,
						normalizerFn: CompoundDashNumberNormalizerFn
					}
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0, // Matched!
				isFolder: false,
				sortString: "00000555|00000006//00000123////Part 555-6 123-icle",
				sortStringWithExt: "00000555|00000006//00000123////Part 555-6 123-icle.md",
				ctime: MOCK_TIMESTAMP + 555,
				mtime: MOCK_TIMESTAMP + 666,
				path: 'Some parent folder/Part 555-6 123-icle.md'
			});
		});
	})
	describe('CustomSortGroupType.ExactPrefix', () => {
		it('should correctly recognize exact prefix', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Ref'
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
		})
		it('should correctly recognize exact simple regex prefix', () => {
			// given
			const file: TFile = mockTFile('Ref2erences', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					regexPrefix: {
						regex: /Ref[0-9]/i
					}
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "Ref2erences",
				sortStringWithExt: "Ref2erences.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/Ref2erences.md'
			});
		})
		it('should correctly recognize exact prefix, regexL variant', () => {
			// given
			const file: TFile = mockTFile('Reference i.xxx.vi.mcm', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					regexPrefix: {
						regex: /^Reference *([MDCLXVI]+(?:\.[MDCLXVI]+)*)/i,
						normalizerFn: CompoundDotRomanNumberNormalizerFn
					}
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: '00000001|00000030|00000006|00001900////Reference i.xxx.vi.mcm',
				sortStringWithExt: '00000001|00000030|00000006|00001900////Reference i.xxx.vi.mcm.md',
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/Reference i.xxx.vi.mcm.md'
			});
		})
		it('should correctly process not matching prefix', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Pref'
				}]
			}
			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 1, // This indicates the last+1 idx
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
		})
	})
	describe('CustomSortGroupType.ExactSuffix', () => {
		it('should correctly recognize exact suffix', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactSuffix,
					exactSuffix: 'ces'
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
		})
		it('should correctly recognize exact simple regex suffix', () => {
			// given
			const file: TFile = mockTFile('References 12', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactSuffix,
					regexSuffix: {
						regex: /ces [0-9][0-9]$/i
					}
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References 12",
				sortStringWithExt: "References 12.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References 12.md'
			});
		})
		it('should correctly recognize exact suffix, regexL variant', () => {
			// given
			const file: TFile = mockTFile('Reference i.xxx.vi.mcm', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactSuffix,
					regexSuffix: {
						regex: /  *([MDCLXVI]+(?:\.[MDCLXVI]+)*)$/i,
						normalizerFn: CompoundDotRomanNumberNormalizerFn
					}
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: '00000001|00000030|00000006|00001900////Reference i.xxx.vi.mcm',
				sortStringWithExt: '00000001|00000030|00000006|00001900////Reference i.xxx.vi.mcm.md',
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/Reference i.xxx.vi.mcm.md'
			});
		})
		it('should correctly process not matching suffix', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactSuffix,
					exactSuffix: 'ence'
				}]
			}
			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 1, // This indicates the last+1 idx
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
		})
		it('should correctly process not matching regex suffix', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactSuffix,
					regexSuffix: {
						regex: /ence$/i
					}
				}]
			}
			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 1, // This indicates the last+1 idx
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
		})
	})
	describe('CustomSortGroupType.ExactName', () => {
		it('should correctly recognize exact name', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactName,
					exactText: 'References'
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
		})
		it('should correctly recognize exact simple regex-based name', () => {
			// given
			const file: TFile = mockTFile('References 12', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactName,
					regexPrefix: {
						regex: /^References [0-9][0-9]$/i
					}
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References 12",
				sortStringWithExt: "References 12.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References 12.md'
			});
		})
		it('should correctly recognize exact name, regexL variant', () => {
			// given
			const file: TFile = mockTFile('Reference i.xxx.vi.mcm', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactName,
					regexPrefix: {
						regex: /^Reference  *([MDCLXVI]+(?:\.[MDCLXVI]+)*)$/i,
						normalizerFn: CompoundDotRomanNumberNormalizerFn
					}
				}]
			}

			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: '00000001|00000030|00000006|00001900////Reference i.xxx.vi.mcm',
				sortStringWithExt: '00000001|00000030|00000006|00001900////Reference i.xxx.vi.mcm.md',
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/Reference i.xxx.vi.mcm.md'
			});
		})
		it('should correctly process not matching name', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactName,
					exactText: 'ence'
				}]
			}
			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 1, // This indicates the last+1 idx
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
		})
		it('should correctly process not matching regex name', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactName,
					regexPrefix: {
						regex: /^Reference$/i
					}
				}]
			}
			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 1, // This indicates the last+1 idx
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
		})
		it('should consume shadow group instead of group, if shadow is present', () => {
			// given
			const file: TFile = mockTFile('gs-123', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactName,
					exactText: 'g-123'
				}],
				groupsShadow: [{
					type: CustomSortGroupType.ExactName,
					exactText: 'gs-123'
				}]
			}
			// when
			const result = determineSortingGroup(file, sortSpec)

			// then
			expect(result).toEqual({
				groupIdx: 0, // This indicates match!
				isFolder: false,
				sortString: "gs-123",
				sortStringWithExt: "gs-123.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/gs-123.md'
			});
		})
	})
	describe('CustomSortGroupType.byMetadataFieldAlphabetical', () => {
		it('should ignore the file item if it has no direct metadata', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasMetadataField,
					withMetadataFieldName: "metadataField1",
					exactPrefix: 'Ref'
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							"References": {
								frontmatter: {
									metadataField1InvalidField: "directMetadataOnFile",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 1,  // The lastIdx+1, group not determined
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
		})
		it('should ignore the folder item if it has no metadata on folder note', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasMetadataField,
					withMetadataFieldName: "metadataField1",
					exactPrefix: 'Ref'
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							"References": {
								frontmatter: {
									metadataField1: undefined,
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 1,  // lastIdx + 1, group not determined
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
		})
		it('should correctly include the File item if has direct metadata (group not sorted by metadata', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasMetadataField,
					withMetadataFieldName: "metadataField1",
					exactPrefix: 'Ref'
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'Some parent folder/References.md': {
								frontmatter: {
									"metadataField1": "directMetadataOnFile",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			} as FolderItemForSorting);
		})
		it('should correctly include the Folder item if it has folder note metadata (group not sorted by metadata', () => {
			// given
			const folder: TFolder = mockTFolder('References');
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasMetadataField,
					withMetadataFieldName: "metadataField1",
					exactPrefix: 'Ref'
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'References/References.md': {
								frontmatter: {
									"metadataField1": "directMetadataOnFile",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(folder, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: true,
				sortString: "References",
				sortStringWithExt: "References",
				ctime: DEFAULT_FOLDER_CTIME,
				mtime: DEFAULT_FOLDER_MTIME,
				path: 'References',
				folder: folder
			} as FolderItemForSorting);
		})
	})
	describe('CustomSortGroupType.HasMetadataField with value matcher', () => {
		const FIELD = 'status'
		const MATCHED = 0
		const NOT_MATCHED = 1  // The lastIdx+1, group not determined

		const FILE_PATH = 'Some parent folder/References.md'
		const FOLDER_NOTE_PATH = 'References/References.md'
		const INDEX_NOTE_PATH = 'References/index.md'

		type Frontmatter = { [key: string]: any }
		type NotesFrontmatter = { [path: string]: Frontmatter | undefined }

		const sortSpecFor = (matcherSpec?: string): CustomSortSpec => ({
			targetFoldersPaths: ['/'],
			groups: [{
				type: CustomSortGroupType.HasMetadataField,
				withMetadataFieldName: FIELD,
				withMetadataMatcher: matcherSpec ? tryParseAsMDataMatcherSpec(matcherSpec)!.m : undefined
			}]
		})
		// A path absent in notes => no such note, undefined frontmatter => a note w/o any properties
		const ctxFor = (notes: NotesFrontmatter, indexNoteBasename?: string): ProcessingContext => ({
			_mCache: {
				getCache: (path: string): CachedMetadata | null => {
					if (!(path in notes)) return null
					const frontmatter = notes[path]
					return frontmatter ? { frontmatter: { ...frontmatter, position: MockedLoc } } : {}
				}
			} as MetadataCache,
			plugin: {
				indexNoteBasename: () => indexNoteBasename
			} as CustomSortPluginAPI
		})
		const groupIdxOfFile = (matcherSpec: string | undefined, notes: NotesFrontmatter) =>
			determineSortingGroup(mockTFile('References', 'md'), sortSpecFor(matcherSpec), ctxFor(notes)).groupIdx
		const groupIdxOfFolder = (matcherSpec: string | undefined, notes: NotesFrontmatter, indexNoteBasename?: string) =>
			determineSortingGroup(mockTFolder('References'), sortSpecFor(matcherSpec), ctxFor(notes, indexNoteBasename)).groupIdx

		it.each([
			['value(unread)', 'unread', MATCHED],
			['value(unread)', 'reading', NOT_MATCHED],

			// 0, false and '' are regular values
			['value(0)', 0, MATCHED],
			['valueN(0)', 0, MATCHED],
			['valueF(0.0)', 0, MATCHED],
			['valueB(0)', 0, MATCHED],
			['valueN(1)', 0, NOT_MATCHED],
			['value(false)', false, MATCHED],
			['valueB(false)', false, MATCHED],
			['valueB(true)', false, NOT_MATCHED],
			['value()', '', MATCHED],
			['valueE()', '', MATCHED],
			['value(unread)', '', NOT_MATCHED],

			// valueN() - decimals in metadata are cut off towards zero
			['valueN(5)', 5, MATCHED],
			['valueN(5)', 5.7, MATCHED],
			['valueN(5)', '5.7', MATCHED],
			['valueN(5)', 6, NOT_MATCHED],
			['valueN(5)', 4.9, NOT_MATCHED],
			['valueN(-5)', -5.7, MATCHED],
			['valueN(-5)', -6, NOT_MATCHED],
			['valueN(0)', 0.9, MATCHED],
			['valueN(0)', -0.9, MATCHED],
			['valueN(0)', 1, NOT_MATCHED],
			['valueN(3000000000)', 3000000000, MATCHED],
			['valueN(3000000000)', '3000000000', MATCHED],
			['valueN(-3000000000)', -3000000000, MATCHED],
			['valueN(3000000000)', 3000000001, NOT_MATCHED],
			['valueN(20250217123000)', 20250217123000, MATCHED],

			// valueF() - exact comparison
			['valueF(5.7)', 5.7, MATCHED],
			['valueF(5.0)', 5, MATCHED],
			['valueF(5.0)', 5.7, NOT_MATCHED],

			// not-empty-value
			['not-empty-value', 'unread', MATCHED],
			['not-empty-value', 0, MATCHED],
			['not-empty-value', false, MATCHED],
			['not-empty-value', ['a'], MATCHED],
			['not-empty-value', '', NOT_MATCHED],
			['not-empty-value', '  ', MATCHED],
			['not-empty-value', [], NOT_MATCHED],

			// list matchers
			['contains(urgent)', ['urgent', 'work'], MATCHED],
			['contains(urgent)', 'urgent', MATCHED],
			['contains(urgent)', ['work'], NOT_MATCHED],
			['contains(urgent)', [], NOT_MATCHED],
			['containsAny(a,b)', ['b'], MATCHED],
			['containsAll(a,b)', ['a'], NOT_MATCHED],
			['containsAll(a,b)', ['b', 'a'], MATCHED],
			['containsD(unread:unread)', [], NOT_MATCHED],
			['containsN(5)', [5], MATCHED],
			['value(a)', ['a'], NOT_MATCHED],  // value*() matchers don't match lists

			// range matchers, the sample from PR #196
			['range(,123)', 0, MATCHED],
			['range(,123)', 122, MATCHED],
			['range(,123)', 123, NOT_MATCHED],
			['range[123,456]', 123, MATCHED],
			['range[123,456]', 456, MATCHED],
			['range[123,456]', 457, NOT_MATCHED],
			['range(456,)', 1000, MATCHED],
			['range(456,)', 456, NOT_MATCHED],
			['rangeN(,123)', 0, MATCHED],
			['rangeN[0,10]', false, MATCHED],
			['rangeF[0.0,0.5]', 0, MATCHED],
			['rangeE[a,b]', '', NOT_MATCHED],
			['range(,)', '', MATCHED],

			// 0, false and '' are not replaced with the default
			['valueD(unread:unread)', 0, NOT_MATCHED],
			['valueD(unread:unread)', false, NOT_MATCHED],
			['valueD(unread:unread)', '', NOT_MATCHED],
			['valueED(unread:unread)', '', NOT_MATCHED],
			['valueD(unread:reading)', 'unread', MATCHED],
			['valueD(unread:unread)', 'reading', NOT_MATCHED],
		])('%s and file with metadata value >%s< should give group idx %s', (matcherSpec: string, value: any, groupIdx: number) => {
			expect(groupIdxOfFile(matcherSpec, {[FILE_PATH]: {[FIELD]: value}})).toBe(groupIdx)
		})

		describe.each<[string, NotesFrontmatter]>([
			['empty field', {[FILE_PATH]: {[FIELD]: null}}],
			['missing field', {[FILE_PATH]: {other: 'unread'}}],
			['note without any properties', {[FILE_PATH]: undefined}],
			['no metadata cache entry (e.g. an image)', {}],
		])('file with %s', (_: string, notes: NotesFrontmatter) => {
			it.each([
				['value(unread)', NOT_MATCHED],
				['value()', NOT_MATCHED],
				['valueE()', NOT_MATCHED],
				['valueN(0)', NOT_MATCHED],
				['valueN(5)', NOT_MATCHED],
				['valueF(0.0)', NOT_MATCHED],
				['valueB(false)', NOT_MATCHED],
				['valueD(unread:unread)', MATCHED],
				['valueD(unread:reading)', NOT_MATCHED],
				['valueED(unread:unread)', MATCHED],
				['valueED(unread:reading)', NOT_MATCHED],
				['not-empty-value', NOT_MATCHED],
				['contains(unread)', NOT_MATCHED],
				['containsAll(unread)', NOT_MATCHED],
				['containsD(unread:unread)', MATCHED],
				['containsAnyD(a,unread:unread)', MATCHED],
				['containsAllD(a,b:a,b)', MATCHED],
				['containsAllD(a,b:a)', NOT_MATCHED],
				['range(,)', NOT_MATCHED],
				['rangeE(,)', NOT_MATCHED],
				['rangeN(,)', NOT_MATCHED],
				['rangeF(,)', NOT_MATCHED],
			])('%s should give group idx %s', (matcherSpec: string, groupIdx: number) => {
				expect(groupIdxOfFile(matcherSpec, notes)).toBe(groupIdx)
			})
		})

		it.each<[string, NotesFrontmatter, string | undefined, string, number]>([
			['folder note only', {[FOLDER_NOTE_PATH]: {[FIELD]: 'unread'}}, undefined, 'value(unread)', MATCHED],
			['folder note, index note configured but absent', {[FOLDER_NOTE_PATH]: {[FIELD]: 'unread'}}, 'index', 'value(unread)', MATCHED],
			['folder note, index note w/o the field', {[FOLDER_NOTE_PATH]: {[FIELD]: 'unread'}, [INDEX_NOTE_PATH]: {other: 'a'}}, 'index', 'value(unread)', MATCHED],
			['folder note, index note with empty field', {[FOLDER_NOTE_PATH]: {[FIELD]: 'unread'}, [INDEX_NOTE_PATH]: {[FIELD]: null}}, 'index', 'value(unread)', MATCHED],
			['index note only', {[INDEX_NOTE_PATH]: {[FIELD]: 'unread'}}, 'index', 'value(unread)', MATCHED],
			['both, index note value matches', {[FOLDER_NOTE_PATH]: {[FIELD]: 'reading'}, [INDEX_NOTE_PATH]: {[FIELD]: 'unread'}}, 'index', 'value(unread)', MATCHED],
			['both, only folder note value matches', {[FOLDER_NOTE_PATH]: {[FIELD]: 'unread'}, [INDEX_NOTE_PATH]: {[FIELD]: 'reading'}}, 'index', 'value(unread)', NOT_MATCHED],
			['both, false in index note has the priority', {[FOLDER_NOTE_PATH]: {[FIELD]: true}, [INDEX_NOTE_PATH]: {[FIELD]: false}}, 'index', 'valueB(false)', MATCHED],
			['neither, no default', {}, 'index', 'value(unread)', NOT_MATCHED],
			['list in folder note', {[FOLDER_NOTE_PATH]: {[FIELD]: ['a', 'unread']}}, 'index', 'contains(unread)', MATCHED],
			['list in index note has the priority', {[FOLDER_NOTE_PATH]: {[FIELD]: ['unread']}, [INDEX_NOTE_PATH]: {[FIELD]: ['a']}}, 'index', 'contains(unread)', NOT_MATCHED],
			['not-empty-value in folder note', {[FOLDER_NOTE_PATH]: {[FIELD]: 'a'}}, 'index', 'not-empty-value', MATCHED],
			['not-empty-value, empty field in index note, value in folder note', {[FOLDER_NOTE_PATH]: {[FIELD]: 'a'}, [INDEX_NOTE_PATH]: {[FIELD]: null}}, 'index', 'not-empty-value', MATCHED],
			['not-empty-value, empty field in both', {[FOLDER_NOTE_PATH]: {[FIELD]: null}, [INDEX_NOTE_PATH]: {[FIELD]: null}}, 'index', 'not-empty-value', NOT_MATCHED],
			['not-empty-value, neither', {}, 'index', 'not-empty-value', NOT_MATCHED],
			['neither, default applies', {}, 'index', 'valueD(unread:unread)', MATCHED],
			['neither and no index note configured, default applies', {}, undefined, 'valueD(unread:unread)', MATCHED],
		])('folder: %s', (_: string, notes: NotesFrontmatter, indexNoteBasename: string | undefined, matcherSpec: string, groupIdx: number) => {
			expect(groupIdxOfFolder(matcherSpec, notes, indexNoteBasename)).toBe(groupIdx)
		})

		it('without matcher only the presence of the field should matter', () => {
			expect(groupIdxOfFile(undefined, {[FILE_PATH]: {[FIELD]: null}})).toBe(MATCHED)
			expect(groupIdxOfFile(undefined, {[FILE_PATH]: {[FIELD]: false}})).toBe(MATCHED)
			expect(groupIdxOfFile(undefined, {[FILE_PATH]: {other: 'a'}})).toBe(NOT_MATCHED)
			expect(groupIdxOfFile(undefined, {})).toBe(NOT_MATCHED)
			expect(groupIdxOfFolder(undefined, {[FOLDER_NOTE_PATH]: {[FIELD]: null}}, 'index')).toBe(MATCHED)
			expect(groupIdxOfFolder(undefined, {[INDEX_NOTE_PATH]: {[FIELD]: null}}, 'index')).toBe(MATCHED)
			expect(groupIdxOfFolder(undefined, {}, 'index')).toBe(NOT_MATCHED)
		})
	})
	describe('CustomSortGroupType.BookmarkedOnly', () => {
		it('should not match not bookmarked file', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.BookmarkedOnly
				}]
			}
			const bookmarksPluginInstance: Partial<BookmarksPluginInterface> = {
				determineBookmarkOrder: jest.fn( function(path: string): number | undefined {
					return undefined
				})
			}

			// when
			const result = determineSortingGroup(file, sortSpec, {
				bookmarksPluginInstance: bookmarksPluginInstance as BookmarksPluginInterface
			} as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 1,  // The lastIdx+1, group not determined
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
			expect(bookmarksPluginInstance.determineBookmarkOrder).toHaveBeenCalledTimes(1)
		})
		it('should match bookmarked file', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.BookmarkedOnly
				}]
			}
			const BOOKMARK_ORDER = 123
			const bookmarksPluginInstance: Partial<BookmarksPluginInterface> = {
				determineBookmarkOrder: jest.fn( function(path: string): number | undefined {
					return path === 'Some parent folder/References.md' ? BOOKMARK_ORDER : undefined
				})
			}

			// when
			const result = determineSortingGroup(file, sortSpec, {
				bookmarksPluginInstance: bookmarksPluginInstance as BookmarksPluginInterface
			} as ProcessingContext)

			// then
			expect(result).toEqual({
				bookmarkedIdx: BOOKMARK_ORDER,
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
			expect(bookmarksPluginInstance.determineBookmarkOrder).toHaveBeenCalledTimes(1)
		})
	})
	describe('CustomSortGroupType.HasIcon', () => {
		it('should not match file w/o icon', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasIcon
				}]
			}
			const obsidianIconFolderPluginInstance: Partial<ObsidianIconFolder_PluginInstance> = {
				getData: jest.fn( function(): ObsidianIconFolderPlugin_Data {
					return {settings: {}}  // The obsidian-folder-icon plugin keeps the settings there indeed ;-)
				})
			}

			// when
			const result = determineSortingGroup(file, sortSpec, {
				iconFolderPluginInstance: obsidianIconFolderPluginInstance as ObsidianIconFolder_PluginInstance
			} as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 1,  // The lastIdx+1, group not determined
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
			expect(obsidianIconFolderPluginInstance.getData).toHaveBeenCalledTimes(1)
		})
		it('should not match file with icon of different name', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasIcon,
					iconName: 'IncorrectIconName'
				}]
			}
			const obsidianIconFolderPluginInstance: Partial<ObsidianIconFolder_PluginInstance> = {
				getData: jest.fn( function(): ObsidianIconFolderPlugin_Data {
					return {
						settings: {}, // The obsidian-folder-icon plugin keeps the settings there indeed ;-)
						'Some parent folder/References.md': 'CorrectIconName'
					}
				})
			}

			// when
			const result = determineSortingGroup(file, sortSpec, {
				iconFolderPluginInstance: obsidianIconFolderPluginInstance as ObsidianIconFolder_PluginInstance
			} as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 1,  // The lastIdx+1, group not determined
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
			expect(obsidianIconFolderPluginInstance.getData).toHaveBeenCalledTimes(1)
		})
		it('should match file with any icon', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasIcon
				}]
			}
			const obsidianIconFolderPluginInstance: Partial<ObsidianIconFolder_PluginInstance> = {
				getData: jest.fn( function(): ObsidianIconFolderPlugin_Data {
					return {
						settings: {}, // The obsidian-folder-icon plugin keeps the settings there indeed ;-)
						'Some parent folder/References.md': 'Irrelevant icon name, only presence matters'
					}
				})
			}

			// when
			const result = determineSortingGroup(file, sortSpec, {
				iconFolderPluginInstance: obsidianIconFolderPluginInstance as ObsidianIconFolder_PluginInstance
			} as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
			expect(obsidianIconFolderPluginInstance.getData).toHaveBeenCalledTimes(1)
		})
		it('should match file with icon of expected name', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasIcon,
					iconName: 'CorrectIconName'
				}]
			}
			const obsidianIconFolderPluginInstance: Partial<ObsidianIconFolder_PluginInstance> = {
				getData: jest.fn( function(): ObsidianIconFolderPlugin_Data {
					return {
						settings: {}, // The obsidian-folder-icon plugin keeps the settings there indeed ;-)
						'Some parent folder/References.md': 'CorrectIconName'
					}
				})
			}

			// when
			const result = determineSortingGroup(file, sortSpec, {
				iconFolderPluginInstance: obsidianIconFolderPluginInstance as ObsidianIconFolder_PluginInstance
			} as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md'
			});
			expect(obsidianIconFolderPluginInstance.getData).toHaveBeenCalledTimes(1)
		})
		it('should not match folder w/o icon', () => {
			// given
			const folder: TFolder = mockTFolder('TestEmptyFolder');
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasIcon
				}]
			}
			const obsidianIconFolderPluginInstance: Partial<ObsidianIconFolder_PluginInstance> = {
				getData: jest.fn( function(): ObsidianIconFolderPlugin_Data {
					return {settings: {}}  // The obsidian-folder-icon plugin keeps the settings there indeed ;-)
				})
			}

			// when
			const result = determineSortingGroup(folder, sortSpec, {
				iconFolderPluginInstance: obsidianIconFolderPluginInstance as ObsidianIconFolder_PluginInstance
			} as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 1,  // The lastIdx+1, group not determined
				isFolder: true,
				sortString: "TestEmptyFolder",
				sortStringWithExt: "TestEmptyFolder",

				ctime: 0,
				mtime: 0,
				path: 'TestEmptyFolder',
				folder: {
					children: [],
					isRoot: expect.any(Function),
					name: "TestEmptyFolder",
					parent: {},
					path: "TestEmptyFolder",
					vault: {}
				}
			});
			expect(obsidianIconFolderPluginInstance.getData).toHaveBeenCalledTimes(1)
		})
		it('should match folder with any icon (icon specified by string alone)', () => {
			// given
			const folder: TFolder = mockTFolderWithChildren('TestEmptyFolder');
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasIcon
				}]
			}
			const obsidianIconFolderPluginInstance: Partial<ObsidianIconFolder_PluginInstance> = {
				getData: jest.fn( function(): ObsidianIconFolderPlugin_Data {
					return {
						settings: {}, // The obsidian-folder-icon plugin keeps the settings there indeed ;-)
						'TestEmptyFolder': 'Irrelevant icon name, only presence matters'
					}
				})
			}

			// when
			const result = determineSortingGroup(folder, sortSpec, {
				iconFolderPluginInstance: obsidianIconFolderPluginInstance as ObsidianIconFolder_PluginInstance
			} as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: true,
				sortString: "TestEmptyFolder",
				sortStringWithExt: "TestEmptyFolder",

				ctime: 0,
				mtime: 0,
				path: 'TestEmptyFolder',
				folder: {
					children: expect.any(Array),
					isRoot: expect.any(Function),
					name: "TestEmptyFolder",
					parent: {},
					path: "TestEmptyFolder",
					vault: {}
				}
			});
			expect(obsidianIconFolderPluginInstance.getData).toHaveBeenCalledTimes(1)
		})
		it('should match folder with any icon (icon specified together with inheritance)', () => {
			// given
			const folder: TFolder = mockTFolderWithChildren('TestEmptyFolder');
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasIcon
				}]
			}
			const obsidianIconFolderPluginInstance: Partial<ObsidianIconFolder_PluginInstance> = {
				getData: jest.fn( function(): ObsidianIconFolderPlugin_Data {
					return {
						settings: {}, // The obsidian-folder-icon plugin keeps the settings there indeed ;-)
						'TestEmptyFolder': {
							iconName: 'ConfiguredIcon',
							inheritanceIcon: 'ConfiguredInheritanceIcon'
						}
					}
				})
			}

			// when
			const result = determineSortingGroup(folder, sortSpec, {
				iconFolderPluginInstance: obsidianIconFolderPluginInstance as ObsidianIconFolder_PluginInstance
			} as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: true,
				sortString: "TestEmptyFolder",
				sortStringWithExt: "TestEmptyFolder",

				ctime: 0,
				mtime: 0,
				path: 'TestEmptyFolder',
				folder: {
					children: expect.any(Array),
					isRoot: expect.any(Function),
					name: "TestEmptyFolder",
					parent: {},
					path: "TestEmptyFolder",
					vault: {}
				}
			});
			expect(obsidianIconFolderPluginInstance.getData).toHaveBeenCalledTimes(1)
		})
		it('should match folder with specified icon (icon specified by string alone)', () => {
			// given
			const folder: TFolder = mockTFolderWithChildren('TestEmptyFolder');
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasIcon,
					iconName: 'ConfiguredIcon-by-string'
				}]
			}
			const obsidianIconFolderPluginInstance: Partial<ObsidianIconFolder_PluginInstance> = {
				getData: jest.fn( function(): ObsidianIconFolderPlugin_Data {
					return {
						settings: {}, // The obsidian-folder-icon plugin keeps the settings there indeed ;-)
						'TestEmptyFolder': 'ConfiguredIcon-by-string'
					}
				})
			}

			// when
			const result = determineSortingGroup(folder, sortSpec, {
				iconFolderPluginInstance: obsidianIconFolderPluginInstance as ObsidianIconFolder_PluginInstance
			} as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: true,
				sortString: "TestEmptyFolder",
				sortStringWithExt: "TestEmptyFolder",

				ctime: 0,
				mtime: 0,
				path: 'TestEmptyFolder',
				folder: {
					children: expect.any(Array),
					isRoot: expect.any(Function),
					name: "TestEmptyFolder",
					parent: {},
					path: "TestEmptyFolder",
					vault: {}
				}
			});
			expect(obsidianIconFolderPluginInstance.getData).toHaveBeenCalledTimes(1)
		})
		it('should match folder with specified icon (icon specified together with inheritance)', () => {
			// given
			const folder: TFolder = mockTFolderWithChildren('TestEmptyFolder');
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasIcon,
					iconName: 'ConfiguredIcon'
				}]
			}
			const obsidianIconFolderPluginInstance: Partial<ObsidianIconFolder_PluginInstance> = {
				getData: jest.fn( function(): ObsidianIconFolderPlugin_Data {
					return {
						settings: {}, // The obsidian-folder-icon plugin keeps the settings there indeed ;-)
						'TestEmptyFolder': {
							iconName: 'ConfiguredIcon',
							inheritanceIcon: 'ConfiguredInheritanceIcon'
						}
					}
				})
			}

			// when
			const result = determineSortingGroup(folder, sortSpec, {
				iconFolderPluginInstance: obsidianIconFolderPluginInstance as ObsidianIconFolder_PluginInstance
			} as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: true,
				sortString: "TestEmptyFolder",
				sortStringWithExt: "TestEmptyFolder",

				ctime: 0,
				mtime: 0,
				path: 'TestEmptyFolder',
				folder: {
					children: expect.any(Array),
					isRoot: expect.any(Function),
					name: "TestEmptyFolder",
					parent: {},
					path: "TestEmptyFolder",
					vault: {}
				}
			});
			expect(obsidianIconFolderPluginInstance.getData).toHaveBeenCalledTimes(1)
		})
		it('should not match folder with different icon (icon specified by string alone)', () => {
			// given
			const folder: TFolder = mockTFolderWithChildren('TestEmptyFolder');
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasIcon,
					iconName: 'ConfiguredIcon-by-string'
				}]
			}
			const obsidianIconFolderPluginInstance: Partial<ObsidianIconFolder_PluginInstance> = {
				getData: jest.fn( function(): ObsidianIconFolderPlugin_Data {
					return {
						settings: {}, // The obsidian-folder-icon plugin keeps the settings there indeed ;-)
						'TestEmptyFolder': 'AnotherConfiguredIcon-by-string'
					}
				})
			}

			// when
			const result = determineSortingGroup(folder, sortSpec, {
				iconFolderPluginInstance: obsidianIconFolderPluginInstance as ObsidianIconFolder_PluginInstance
			} as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 1, // lastIdx+1 - no match
				isFolder: true,
				sortString: "TestEmptyFolder",
				sortStringWithExt: "TestEmptyFolder",
				ctime: 0,
				mtime: 0,
				path: 'TestEmptyFolder',
				folder: {
					children: expect.any(Array),
					isRoot: expect.any(Function),
					name: "TestEmptyFolder",
					parent: {},
					path: "TestEmptyFolder",
					vault: {}
				}
			});
			expect(obsidianIconFolderPluginInstance.getData).toHaveBeenCalledTimes(1)
		})
		it('should not match folder with different icon (icon specified together with inheritance)', () => {
			// given
			const folder: TFolder = mockTFolderWithChildren('TestEmptyFolder');
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasIcon,
					iconName: 'ConfiguredIcon'
				}]
			}
			const obsidianIconFolderPluginInstance: Partial<ObsidianIconFolder_PluginInstance> = {
				getData: jest.fn( function(): ObsidianIconFolderPlugin_Data {
					return {
						settings: {}, // The obsidian-folder-icon plugin keeps the settings there indeed ;-)
						'TestEmptyFolder': {
							iconName: 'OtherConfiguredIcon',
							inheritanceIcon: 'ConfiguredInheritanceIcon'
						}
					}
				})
			}

			// when
			const result = determineSortingGroup(folder, sortSpec, {
				iconFolderPluginInstance: obsidianIconFolderPluginInstance as ObsidianIconFolder_PluginInstance
			} as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 1,  // lastIdx+1 - no match
				isFolder: true,
				sortString: "TestEmptyFolder",
				sortStringWithExt: "TestEmptyFolder",
				ctime: 0,
				mtime: 0,
				path: 'TestEmptyFolder',
				folder: {
					children: expect.any(Array),
					isRoot: expect.any(Function),
					name: "TestEmptyFolder",
					parent: {},
					path: "TestEmptyFolder",
					vault: {}
				}
			});
			expect(obsidianIconFolderPluginInstance.getData).toHaveBeenCalledTimes(1)
		})
	})
	describe('when sort by metadata is involved', () => {
		it('should correctly read direct metadata from File item (order by metadata set on group) alph', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Ref',
					sorting: { order: CustomSortOrder.byMetadataFieldAlphabetical,
						byMetadata: 'metadata-field-for-sorting',
					},
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'Some parent folder/References.md': {
								frontmatter: {
									"metadata-field-for-sorting": "direct metadata on file",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md',
				metadataFieldValue: 'direct metadata on file'
			} as FolderItemForSorting);
		})
		it('should correctly read direct metadata from File item (order by metadata set on group) alph rev', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Ref',
					sorting: { order: CustomSortOrder.byMetadataFieldAlphabeticalReverse,
						byMetadata: 'metadata-field-for-sorting',},
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'Some parent folder/References.md': {
								frontmatter: {
									"metadata-field-for-sorting": "direct metadata on file",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md',
				metadataFieldValue: 'direct metadata on file'
			} as FolderItemForSorting);
		})
		it('should correctly read direct metadata from File item (order by metadata set on group) true alph', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Ref',
					sorting: { order: CustomSortOrder.byMetadataFieldTrueAlphabetical,
						byMetadata: 'metadata-field-for-sorting', },
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'Some parent folder/References.md': {
								frontmatter: {
									"metadata-field-for-sorting": "direct metadata on file",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md',
				metadataFieldValue: 'direct metadata on file'
			} as FolderItemForSorting);
		})
		it('should correctly read direct metadata from File item (order by metadata set on group) true alph rev', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Ref',
					sorting: { order: CustomSortOrder.byMetadataFieldTrueAlphabeticalReverse,
						byMetadata: 'metadata-field-for-sorting', },
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'Some parent folder/References.md': {
								frontmatter: {
									"metadata-field-for-sorting": "direct metadata on file",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md',
				metadataFieldValue: 'direct metadata on file'
			} as FolderItemForSorting);
		})
		it('should correctly read direct metadata from folder note item (order by metadata set on group)', () => {
			// given
			const folder: TFolder = mockTFolder('References');
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Ref',
					sorting: { order: CustomSortOrder.byMetadataFieldAlphabeticalReverse,
						byMetadata: 'metadata-field-for-sorting', },
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'References/References.md': {
								frontmatter: {
									'metadata-field-for-sorting': "metadata on folder note",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(folder, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: true,
				sortString: "References",
				sortStringWithExt: "References",
				ctime: DEFAULT_FOLDER_CTIME,
				mtime: DEFAULT_FOLDER_MTIME,
				path: 'References',
				metadataFieldValue: 'metadata on folder note',
				folder: folder
			} as FolderItemForSorting);
		})
		it('should correctly read direct metadata from File item (order by metadata set on target folder)', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Ref',
					sorting: { order: CustomSortOrder.byMetadataFieldAlphabetical },
				}],
				defaultSorting: { order: CustomSortOrder.byMetadataFieldAlphabeticalReverse,
					byMetadata: 'metadata-field-for-sorting-specified-on-target-folder'
				}
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'Some parent folder/References.md': {
								frontmatter: {
									"metadata-field-for-sorting-specified-on-target-folder": "direct metadata on file, not obvious",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md',
				metadataFieldValueForDerived: 'direct metadata on file, not obvious'
			} as FolderItemForSorting);
		})
		it('should correctly read direct metadata from File item (order by metadata set on group, no metadata name specified on group)', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasMetadataField,
					sorting: { order: CustomSortOrder.byMetadataFieldAlphabetical, },
					withMetadataFieldName: 'field-used-with-with-metadata-syntax'
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'Some parent folder/References.md': {
								frontmatter: {
									'field-used-with-with-metadata-syntax': "direct metadata on file, tricky",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md',
				metadataFieldValue: 'direct metadata on file, tricky'
			} as FolderItemForSorting);
		})
		it('should correctly read direct metadata from File item (order by metadata set on group, no metadata name specified anywhere)', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Ref',
					sorting: { order: CustomSortOrder.byMetadataFieldAlphabetical },
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'Some parent folder/References.md': {
								frontmatter: {
									'sort-index-value': "direct metadata on file, under default name",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md',
				metadataFieldValue: 'direct metadata on file, under default name'
			} as FolderItemForSorting);
		})
	})

	describe('when sort by metadata is involved (specified in secondary sort, for group of for target folder)', () => {
		it('should correctly read direct metadata from File item (order by metadata set on group) alph', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Ref',
					sorting: { order: CustomSortOrder.alphabetical, },
					secondarySorting: { order: CustomSortOrder.byMetadataFieldAlphabetical,
						byMetadata: 'metadata-field-for-sorting', },
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'Some parent folder/References.md': {
								frontmatter: {
									"metadata-field-for-sorting": "direct metadata on file",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md',
				metadataFieldValueSecondary: 'direct metadata on file'
			} as FolderItemForSorting);
		})
		it('should correctly read direct metadata from File item (order by metadata set on group) alph rev', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Ref',
					sorting: { order: CustomSortOrder.alphabeticalReverse, },
					secondarySorting: { order: CustomSortOrder.byMetadataFieldAlphabeticalReverse,
						byMetadata: 'metadata-field-for-sorting', },
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'Some parent folder/References.md': {
								frontmatter: {
									"metadata-field-for-sorting": "direct metadata on file",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md',
				metadataFieldValueSecondary: 'direct metadata on file'
			} as FolderItemForSorting);
		})
		it('should correctly read direct metadata from File item (order by metadata set on group) true alph', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Ref',
					sorting: { order: CustomSortOrder.byMetadataFieldTrueAlphabetical,
						byMetadata: 'non-existing-mdata'},
					secondarySorting: { order: CustomSortOrder.byMetadataFieldTrueAlphabetical,
						byMetadata: 'metadata-field-for-sorting'},
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'Some parent folder/References.md': {
								frontmatter: {
									"metadata-field-for-sorting": "direct metadata on file",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md',
				metadataFieldValueSecondary: 'direct metadata on file'
			} as FolderItemForSorting);
		})
		it('should correctly read direct metadata from File item (order by metadata set on group) true alph rev (dbl mdata)', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Ref',
					sorting: { order: CustomSortOrder.byMetadataFieldTrueAlphabetical,
						byMetadata: 'metadata-field-for-sorting',
					},
					secondarySorting: { order: CustomSortOrder.byMetadataFieldTrueAlphabeticalReverse,
						byMetadata: 'metadata-field-for-sorting secondary',
					},
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'Some parent folder/References.md': {
								frontmatter: {
									"metadata-field-for-sorting": "direct metadata on file",
									"metadata-field-for-sorting secondary": "direct another metadata on file",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md',
				metadataFieldValue: 'direct metadata on file',
				metadataFieldValueSecondary: 'direct another metadata on file'
			} as FolderItemForSorting);
		})
		it('should correctly read direct metadata from folder note item (order by metadata set on group)', () => {
			// given
			const folder: TFolder = mockTFolder('References');
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Ref',
					sorting: { order: CustomSortOrder.standardObsidian },
					secondarySorting: { order: CustomSortOrder.byMetadataFieldAlphabeticalReverse,
						byMetadata: 'metadata-field-for-sorting'
					},
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'References/References.md': {
								frontmatter: {
									'metadata-field-for-sorting': "metadata on folder note",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(folder, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: true,
				sortString: "References",
				sortStringWithExt: "References",
				ctime: DEFAULT_FOLDER_CTIME,
				mtime: DEFAULT_FOLDER_MTIME,
				path: 'References',
				metadataFieldValueSecondary: 'metadata on folder note',
				folder: folder
			} as FolderItemForSorting);
		})
		it('should correctly read direct metadata from File item (order by metadata set on target folder)', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Ref',
					sorting: { order: CustomSortOrder.trueAlphabetical, },
					secondarySorting: { order: CustomSortOrder.byMetadataFieldAlphabetical },
				}],
				defaultSorting: { order: CustomSortOrder.byCreatedTime, },
				defaultSecondarySorting: { order: CustomSortOrder.byMetadataFieldAlphabeticalReverse,
					byMetadata: 'metadata-field-for-sorting-specified-on-target-folder'
				},
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'Some parent folder/References.md': {
								frontmatter: {
									"metadata-field-for-sorting-specified-on-target-folder": "direct metadata on file, not obvious",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md',
				metadataFieldValueForDerivedSecondary: 'direct metadata on file, not obvious'
			} as FolderItemForSorting);
		})
		it('should correctly read direct metadata from File item (order by metadata set on group, no metadata name specified on group)', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.HasMetadataField,
					sorting: { order: CustomSortOrder.standardObsidian, },
					secondarySorting: { order: CustomSortOrder.byMetadataFieldAlphabetical, },
					withMetadataFieldName: 'field-used-with-with-metadata-syntax'
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'Some parent folder/References.md': {
								frontmatter: {
									'field-used-with-with-metadata-syntax': "direct metadata on file, tricky",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md',
				metadataFieldValueSecondary: 'direct metadata on file, tricky',
			} as FolderItemForSorting);
		})
		it('should correctly read direct metadata from File item (order by metadata set on group, no metadata name specified anywhere)', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Ref',
					sorting: { order: CustomSortOrder.byCreatedTimeReverse, },
					secondarySorting: { order: CustomSortOrder.byMetadataFieldAlphabetical },
				}]
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'Some parent folder/References.md': {
								frontmatter: {
									'sort-index-value': "direct metadata on file, under default name",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md',
				metadataFieldValueSecondary: 'direct metadata on file, under default name',
			} as FolderItemForSorting);
		})
	})

	describe('when sort by metadata is involved, at every level', () => {
		it('should correctly read direct metadata from File item (order by metadata set at each level)', () => {
			// given
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec: CustomSortSpec = {
				targetFoldersPaths: ['/'],
				groups: [{
					type: CustomSortGroupType.ExactPrefix,
					exactPrefix: 'Ref',
					sorting: { order: CustomSortOrder.byMetadataFieldAlphabetical,
						byMetadata: 'mdata-for-primary',
					},
					secondarySorting: { order: CustomSortOrder.byMetadataFieldAlphabeticalReverse,
						byMetadata: 'mdata-for-secondary'
					},
				}],
				defaultSorting: { order: CustomSortOrder.byMetadataFieldTrueAlphabetical,
					byMetadata: 'mdata-for-default-primary',
				},
				defaultSecondarySorting: { order: CustomSortOrder.byMetadataFieldTrueAlphabeticalReverse,
					byMetadata: 'mdata-for-default-secondary'
				},
			}
			const ctx: Partial<ProcessingContext> = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return {
							'Some parent folder/References.md': {
								frontmatter: {
									'mdata-for-primary': "filemdata 1",
									'mdata-for-secondary': "filemdata 2",
									'mdata-for-default-primary': "filemdata 3",
									'mdata-for-default-secondary': "filemdata 4",
									position: MockedLoc
								}
							}
						}[path]
					}
				} as MetadataCache
			}

			// when
			const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)

			// then
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: 'Some parent folder/References.md',
				metadataFieldValue: 'filemdata 1',
				metadataFieldValueSecondary: 'filemdata 2',
				metadataFieldValueForDerived: 'filemdata 3',
				metadataFieldValueForDerivedSecondary: 'filemdata 4',
			} as FolderItemForSorting);
		})
	})

	describe('when sort by metadata with default value is involved', () => {
		const FILE_PATH = 'Some parent folder/References.md'
		const ctxWithFrontmatter = (frontmatter: {[key: string]: any}|undefined): ProcessingContext => ({
			_mCache: {
				getCache: function (path: string): CachedMetadata | undefined {
					return path === FILE_PATH && frontmatter ? { frontmatter: {...frontmatter, position: MockedLoc} } : undefined
				}
			} as MetadataCache
		} as ProcessingContext)
		const specWithDefaults = (sorting: Partial<CustomSort>): CustomSortSpec => ({
			targetFoldersPaths: ['/'],
			groups: [{
				type: CustomSortGroupType.ExactPrefix,
				exactPrefix: 'Ref',
				sorting: {order: CustomSortOrder.byMetadataFieldAlphabetical, byMetadata: 'priority', metadataDefaultValue: '5', ...sorting},
				secondarySorting: {order: CustomSortOrder.byMetadataFieldAlphabetical, byMetadata: 'mdata-2', metadataDefaultValue: 'def 2'},
			}],
			defaultSorting: {order: CustomSortOrder.byMetadataFieldTrueAlphabetical, byMetadata: 'mdata-3', metadataDefaultValue: 'def 3'},
			defaultSecondarySorting: {order: CustomSortOrder.byMetadataFieldTrueAlphabeticalReverse, byMetadata: 'mdata-4', metadataDefaultValue: 'def 4'},
		})
		it.each([
			['no frontmatter at all', undefined, '5'],
			['metadata field missing', {other: 'x'}, '5'],
			['metadata field without value', {priority: null}, '5'],
			['metadata field with value', {priority: '1'}, '1'],
			['metadata field with numeric value', {priority: 0}, 0],
			['metadata field with false value', {priority: false}, false],
			['metadata field with empty string value', {priority: ''}, ''],
		])('should use the default value correctly when %s', (_: string, frontmatter: {[key: string]: any}|undefined, expected: any) => {
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const result = determineSortingGroup(file, specWithDefaults({}), ctxWithFrontmatter(frontmatter))
			expect(result.metadataFieldValue).toStrictEqual(expected)
		})
		it('should apply the default value at every level independently', () => {
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const result = determineSortingGroup(file, specWithDefaults({}), ctxWithFrontmatter({'mdata-3': 'value 3'}))
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: FILE_PATH,
				metadataFieldValue: '5',
				metadataFieldValueSecondary: 'def 2',
				metadataFieldValueForDerived: 'value 3',
				metadataFieldValueForDerivedSecondary: 'def 4',
			} as FolderItemForSorting);
		})
		it('should apply the value extractor to the default value', () => {
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const sortSpec = specWithDefaults({
				byMetadata: 'created',
				metadataValueExtractor: extractorsUnitTests.extractorFnForDate_ddmmyyyy,
				metadataDefaultValue: '01/02/2000'
			})
			expect(extractorsUnitTests.extractorFnForDate_ddmmyyyy('01/02/2000')).toBeDefined()
			expect(determineSortingGroup(file, sortSpec, ctxWithFrontmatter({})).metadataFieldValue)
				.toBe(extractorsUnitTests.extractorFnForDate_ddmmyyyy('01/02/2000'))
			expect(determineSortingGroup(file, sortSpec, ctxWithFrontmatter({created: '03/04/2001'})).metadataFieldValue)
				.toBe(extractorsUnitTests.extractorFnForDate_ddmmyyyy('03/04/2001'))
		})
		it('should prefer the value from the index note of a folder over the default value', () => {
			const folder: TFolder = mockTFolder('References');
			const ctx: ProcessingContext = {
				_mCache: {
					getCache: function (path: string): CachedMetadata | undefined {
						return path === 'References/index.md' ? {frontmatter: {priority: '2', position: MockedLoc}} : undefined
					}
				} as MetadataCache,
				plugin: { indexNoteBasename: () => 'index' } as any
			} as ProcessingContext
			expect(determineSortingGroup(folder, specWithDefaults({}), ctx).metadataFieldValue).toBe('2')
			const ctxNoIndexValue: ProcessingContext = {...ctx, plugin: { indexNoteBasename: () => 'other-index' } as any} as ProcessingContext
			expect(determineSortingGroup(folder, specWithDefaults({}), ctxNoIndexValue).metadataFieldValue).toBe('5')
		})
		it('should sort items without metadata at the position of the default value', () => {
			const fm: {[path: string]: {[key: string]: any}} = {
				'Some parent folder/Ref1.md': {priority: '3'},
				'Some parent folder/Ref2.md': {priority: '7'},
				'Some parent folder/Ref3.md': {},
			}
			const ctxMulti: ProcessingContext = {
				_mCache: {
					getCache: (path: string): CachedMetadata | undefined => fm[path] ? {frontmatter: {...fm[path], position: MockedLoc}} : undefined
				} as MetadataCache
			} as ProcessingContext
			const items = ['Ref1', 'Ref2', 'Ref3'].map((name) => determineSortingGroup(mockTFile(name, 'md', 111, MOCK_TIMESTAMP, MOCK_TIMESTAMP), specWithDefaults({}), ctxMulti))
			const sorterFn = sorterByMetadataField(false, undefined, CollatorCompare)
			expect([...items].sort(sorterFn).map((it) => it.sortString)).toEqual(['Ref1', 'Ref3', 'Ref2'])
			const reverseSorterFn = sorterByMetadataField(true, undefined, CollatorCompare)
			expect([...items].sort(reverseSorterFn).map((it) => it.sortString)).toEqual(['Ref2', 'Ref3', 'Ref1'])
		})
	})

	describe('when sort by metadata with cascading value providers is involved', () => {
		const ctxWithFrontmatters = (fm: {[path: string]: {[key: string]: any}}): ProcessingContext => ({
			_mCache: {
				getCache: (path: string): CachedMetadata | undefined => fm[path] ? {frontmatter: {...fm[path], position: MockedLoc}} : undefined
			} as MetadataCache
		} as ProcessingContext)
		const specWithCascade = (cascade: Array<CustomSort>, mdataExtractor?: MDataExtractor): CustomSortSpec => ({
			targetFoldersPaths: ['/'],
			groups: [{
				type: CustomSortGroupType.ExactPrefix,
				exactPrefix: 'Ref',
				sorting: {order: CustomSortOrder.byMetadataFieldAlphabetical, byMetadata: 'm1', metadataValueExtractor: mdataExtractor, cascade: cascade},
				secondarySorting: {order: CustomSortOrder.byMetadataFieldAlphabetical, byMetadata: 'mdata-2', cascade: [{order: CustomSortOrder.alphabetical}]},
			}],
			defaultSorting: {order: CustomSortOrder.byMetadataFieldTrueAlphabetical, byMetadata: 'mdata-3', cascade: [{order: CustomSortOrder.byMetadataFieldTrueAlphabetical, byMetadata: 'mdata-3b'}]},
			defaultSecondarySorting: {order: CustomSortOrder.byMetadataFieldTrueAlphabetical, cascade: [{order: CustomSortOrder.byMetadataFieldTrueAlphabetical, metadataDefaultValue: 'def 4', defaultValueOnly: true}]},
		})
		const CASCADE: Array<CustomSort> = [
			{order: CustomSortOrder.byMetadataFieldAlphabetical, byMetadata: 'm2'},
			{order: CustomSortOrder.byMetadataFieldAlphabetical, byMetadata: 'm3', metadataDefaultValue: 'def 3'},
		]
		const FILE_PATH = 'Some parent folder/References.md'
		it.each([
			['no frontmatter at all', undefined, 'def 3'],
			['the first value present', {m1: 'v1', m2: 'v2', m3: 'v3'}, 'v1'],
			['the first value missing', {m2: 'v2', m3: 'v3'}, 'v2'],
			['the first value empty', {m1: null, m2: 'v2', m3: 'v3'}, 'v2'],
			['the first value false', {m1: false, m2: 'v2'}, false],
			['the first value empty string', {m1: '', m2: 'v2'}, ''],
			['the first two values missing', {m3: 'v3'}, 'v3'],
			['all values missing', {other: 'x'}, 'def 3'],
		])('should use the first value available in the cascade when %s', (_: string, frontmatter: {[key: string]: any}|undefined, expected: any) => {
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const result = determineSortingGroup(file, specWithCascade(CASCADE), ctxWithFrontmatters(frontmatter ? {[FILE_PATH]: frontmatter} : {}))
			expect(result.metadataFieldValue).toStrictEqual(expected)
		})
		it('should apply the cascade at every level independently', () => {
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const result = determineSortingGroup(file, specWithCascade(CASCADE), ctxWithFrontmatters({[FILE_PATH]: {'mdata-3b': 'value 3b'}}))
			expect(result).toEqual({
				groupIdx: 0,
				isFolder: false,
				sortString: "References",
				sortStringWithExt: "References.md",
				ctime: MOCK_TIMESTAMP + 222,
				mtime: MOCK_TIMESTAMP + 333,
				path: FILE_PATH,
				metadataFieldValue: 'def 3',
				metadataFieldValueSecondary: 'References',
				metadataFieldValueForDerived: 'value 3b',
				metadataFieldValueForDerivedSecondary: 'def 4',
			} as FolderItemForSorting);
		})
		it.each([
			[CustomSortOrder.alphabetical, 'References'],
			[CustomSortOrder.alphabeticalReverse, 'References'],
			[CustomSortOrder.trueAlphabetical, 'References'],
			[CustomSortOrder.excelBase26, 'References'],
			[CustomSortOrder.vscUnicode, 'References'],
			[CustomSortOrder.alphabeticalWithFileExt, 'References.md'],
			[CustomSortOrder.alphabeticalReverseWithFileExt, 'References.md'],
			[CustomSortOrder.trueAlphabeticalReverseWithFileExt, 'References.md'],
			[CustomSortOrder.vscUnicodeNatural, 'References.md'],
		])('should use the title as the value of the cascade step of order %s', (order: CustomSortOrder, expected: string) => {
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const result = determineSortingGroup(file, specWithCascade([{order: order}]), ctxWithFrontmatters({}))
			expect(result.metadataFieldValue).toBe(expected)
		})
		it('should use the default metadata field or the with-metadata: field for the cascade step without metadata name', () => {
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const spec: CustomSortSpec = specWithCascade([{order: CustomSortOrder.byMetadataFieldAlphabetical}])
			const ctx = ctxWithFrontmatters({[FILE_PATH]: {'sort-index-value': 'siv', 'grouping-field': 'gf'}})
			expect(determineSortingGroup(file, spec, ctx).metadataFieldValue).toBe('siv')
			spec.groups[0].withMetadataFieldName = 'grouping-field'
			expect(determineSortingGroup(file, spec, ctx).metadataFieldValue).toBe('gf')
		})
		it('should apply the value extractor of each step independently and continue the cascade when nothing is extracted', () => {
			const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
			const spec: CustomSortSpec = specWithCascade([
				{order: CustomSortOrder.byMetadataFieldAlphabetical, byMetadata: 'm2', metadataValueExtractor: extractorsUnitTests.extractorFnForDate_mmddyyyy},
				{order: CustomSortOrder.byMetadataFieldAlphabetical, metadataDefaultValue: 'zzz', defaultValueOnly: true}
			], extractorsUnitTests.extractorFnForDate_ddmmyyyy)
			expect(determineSortingGroup(file, spec, ctxWithFrontmatters({[FILE_PATH]: {m1: '13/02/2000', m2: '02/14/2001'}})).metadataFieldValue)
				.toBe(extractorsUnitTests.extractorFnForDate_ddmmyyyy('13/02/2000'))
			expect(determineSortingGroup(file, spec, ctxWithFrontmatters({[FILE_PATH]: {m1: 'not a date', m2: '02/14/2001'}})).metadataFieldValue)
				.toBe(extractorsUnitTests.extractorFnForDate_mmddyyyy('02/14/2001'))
			expect(determineSortingGroup(file, spec, ctxWithFrontmatters({[FILE_PATH]: {m2: 'not a date'}})).metadataFieldValue)
				.toBe('zzz')
		})
		it('should extract dates from numeric metadata values (parsed sorting spec)', () => {
			const parsed = new SortingSpecProcessor().parseSortSpecFromText([
				'target-folder: /',
				'/:files',
				'  < a-z by-metadata: created using-extractor: date(yyyymmdd)'
			], 'mock-folder', 'custom-name-note.md')
			const spec: CustomSortSpec = parsed!.sortSpecByPath!['/']
			const ctx = ctxWithFrontmatters({
				'Some parent folder/A.md': {created: 20240315},   // not quoted in YAML, hence a number
				'Some parent folder/B.md': {created: '20230101'},
				'Some parent folder/C.md': {created: 5},
			})
			const items = ['A', 'B', 'C'].map((name) => determineSortingGroup(mockTFile(name, 'md', 111, MOCK_TIMESTAMP, MOCK_TIMESTAMP), spec, ctx))
			expect(items.map((it) => it.metadataFieldValue)).toEqual(['2024-03-15//', '2023-01-01//', undefined])
			const sorterFn = getSorterFnFor(spec.groups[0].sorting!.order, undefined, SortingLevelId.forPrimary)
			expect([...items].sort(sorterFn).map((it) => it.sortString)).toEqual(['B', 'A', 'C'])
		})
		it('should sort items by values from the cascade, interleaved (parsed sorting spec)', () => {
			const parsed = new SortingSpecProcessor().parseSortSpecFromText([
				'target-folder: /',
				'/:files',
				'  < a-z by-metadata: title-override',
				'    < by-metadata: alt-title',
				'      < a-z'
			], 'mock-folder', 'custom-name-note.md')
			const spec: CustomSortSpec = parsed!.sortSpecByPath!['/']
			const ctx = ctxWithFrontmatters({
				'Some parent folder/A.md': {'title-override': 'm'},
				'Some parent folder/B.md': {'alt-title': 'c'},
				'Some parent folder/C.md': {'title-override': 'a', 'alt-title': 'z'},
				'Some parent folder/D.md': {},
				'Some parent folder/x.md': {'title-override': null, 'alt-title': null},
			})
			const items = ['A', 'B', 'C', 'D', 'x'].map((name) => determineSortingGroup(mockTFile(name, 'md', 111, MOCK_TIMESTAMP, MOCK_TIMESTAMP), spec, ctx))
			expect(items.map((it) => it.metadataFieldValue)).toEqual(['m', 'c', 'a', 'D', 'x'])
			const sorterFn = getSorterFnFor(spec.groups[0].sorting!.order, undefined, SortingLevelId.forPrimary)
			expect([...items].sort(sorterFn).map((it) => it.sortString)).toEqual(['C', 'B', 'D', 'A', 'x'])
		})
		describe('with by-sorting-symbol', () => {
			const FM: {[path: string]: {[key: string]: any}} = {
				'Some parent folder/Plain A.md': {timestamp: '20/02/2024'},
				'Some parent folder/Plain B.md': {timestamp: '01/04/2024'},
				'Some parent folder/Mixed Feb-01-2024.md': {timestamp: '01/12/2024'},
			}
			const parseSpec = (orderLines: Array<string>): CustomSortSpec => new SortingSpecProcessor().parseSortSpecFromText([
				'target-folder: /',
				'  /+ ... \\[Mmm-dd-yyyy]',
				'  /+ \\[dd-Mmm-yyyy] ...',
				'  /+ with-metadata: timestamp',
				...orderLines
			], 'mock-folder', 'custom-name-note.md')!.sortSpecByPath!['/']
			const determine = (spec: CustomSortSpec, names: Array<string>) =>
				names.map((name) => determineSortingGroup(mockTFile(name, 'md', 111, MOCK_TIMESTAMP, MOCK_TIMESTAMP), spec, ctxWithFrontmatters(FM)))
			it('should prefer the date from the title over the date from metadata, interleaved (combined groups)', () => {
				const spec = parseSpec([
					'     > a-z by-sorting-symbol',
					'       > by-metadata: timestamp using-extractor: date(dd/mm/yyyy)'
				])
				const items = determine(spec, ['Meeting Mar-05-2024', '12-Jan-2024 Notes', 'Plain A', 'Plain B', 'Mixed Feb-01-2024'])
				expect(items.map((it) => it.groupIdx)).toEqual([0, 0, 0, 0, 0])
				expect(items.map((it) => it.metadataFieldValue)).toEqual([
					'2024-03-05////Meeting Mar-05-2024',
					'2024-01-12////12-Jan-2024 Notes',
					'2024-02-20//',
					'2024-04-01//',
					'2024-02-01////Mixed Feb-01-2024'
				])
				const sorterFn = getSorterFnFor(spec.groups[0].sorting!.order, undefined, SortingLevelId.forPrimary)
				expect([...items].sort(sorterFn).map((it) => it.sortString))
					.toEqual(['Plain B', '2024-03-05////Meeting Mar-05-2024', 'Plain A', '2024-02-01////Mixed Feb-01-2024', '2024-01-12////12-Jan-2024 Notes'])
			})
			it('should give no value when the sorting symbol did not match and there is no cascade', () => {
				const spec = parseSpec(['     > a-z by-sorting-symbol'])
				expect(determine(spec, ['Plain A', 'Meeting Mar-05-2024']).map((it) => it.metadataFieldValue))
					.toEqual([undefined, '2024-03-05////Meeting Mar-05-2024'])
			})
			it('should include the file extension for a-z.', () => {
				const spec = parseSpec(['     < a-z. by-sorting-symbol'])
				expect(determine(spec, ['Meeting Mar-05-2024']).map((it) => it.metadataFieldValue))
					.toEqual(['2024-03-05////Meeting Mar-05-2024.md'])
			})
		})
	})

	it('should correctly apply priority group', () => {
		// given
		const file: TFile = mockTFile('Abcdef!', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
		const sortSpec: CustomSortSpec = {
			groups: [{
				filesOnly: true,
				sorting: { order: CustomSortOrder.alphabetical, },
				type: CustomSortGroupType.MatchAll
			}, {
				foldersOnly: true,
				sorting: { order: CustomSortOrder.alphabetical, },
				type: CustomSortGroupType.MatchAll
			}, {
				exactSuffix: "def!",
				priority: 2,
				sorting: { order: CustomSortOrder.alphabetical, },
				type: CustomSortGroupType.ExactSuffix
			}, {
				exactText: "Abcdef!",
				sorting: { order: CustomSortOrder.alphabetical, },
				priority: 3,
				type: CustomSortGroupType.ExactName
			}, {
				sorting: { order: CustomSortOrder.alphabetical, },
				type: CustomSortGroupType.Outsiders
			}],
			outsidersGroupIdx: 4,
			targetFoldersPaths: ['/'],
			priorityOrder: [3,2,0,1]
		}

		// when
		const result = determineSortingGroup(file, sortSpec)

		// then
		expect(result).toEqual({
			groupIdx: 3,
			isFolder: false,
			sortString: "Abcdef!",
				sortStringWithExt: "Abcdef!.md",
			ctime: MOCK_TIMESTAMP + 222,
			mtime: MOCK_TIMESTAMP + 333,
			path: 'Some parent folder/Abcdef!.md'
		});
	})
	it('should correctly recognize and apply combined group', () => {
		// given
		const file1: TFile = mockTFile('Hello :-) ha', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
		const file2: TFile = mockTFile('Hello World :-)', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
		const sortSpec: CustomSortSpec = {
			groups: [{
				exactSuffix: "def!",
				sorting: { order: CustomSortOrder.alphabeticalReverse, },
				type: CustomSortGroupType.ExactSuffix
			}, {
				exactPrefix: "Hello :-)",
				sorting: { order: CustomSortOrder.alphabeticalReverse, },
				type: CustomSortGroupType.ExactPrefix,
				combineWithIdx: 1
			}, {
				exactText: "Hello World :-)",
				sorting: { order: CustomSortOrder.alphabeticalReverse, },
				type: CustomSortGroupType.ExactName,
				combineWithIdx: 1
			}, {
				filesOnly: true,
				sorting: { order: CustomSortOrder.alphabetical, },
				type: CustomSortGroupType.MatchAll
			}, {
				foldersOnly: true,
				sorting: { order: CustomSortOrder.alphabetical, },
				type: CustomSortGroupType.MatchAll
			}, {
				sorting: { order: CustomSortOrder.alphabetical, },
				type: CustomSortGroupType.Outsiders
			}],
			outsidersGroupIdx: 5,
			targetFoldersPaths: ['/']
		}

		// when
		const result1 = determineSortingGroup(file1, sortSpec)
		const result2 = determineSortingGroup(file2, sortSpec)

		// then
		expect(result1).toEqual({
			groupIdx: 1, // Imposed by combined groups
			isFolder: false,
			sortString: "Hello :-) ha",
				sortStringWithExt: "Hello :-) ha.md",
			ctime: MOCK_TIMESTAMP + 222,
			mtime: MOCK_TIMESTAMP + 333,
			path: 'Some parent folder/Hello :-) ha.md'
		});
		expect(result2).toEqual({
			groupIdx: 1, // Imposed by combined groups
			isFolder: false,
			sortString: "Hello World :-)",
				sortStringWithExt: "Hello World :-).md",
			ctime: MOCK_TIMESTAMP + 222,
			mtime: MOCK_TIMESTAMP + 333,
			path: 'Some parent folder/Hello World :-).md'
		});
	})
	it('should correctly recognize and apply combined group in connection with priorities', () => {
		// given
		const file: TFile = mockTFile('Hello :-)', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
		const sortSpec: CustomSortSpec = {
			groups: [{
				filesOnly: true,
				sorting: { order: CustomSortOrder.alphabetical, },
				type: CustomSortGroupType.MatchAll
			}, {
				foldersOnly: true,
				sorting: { order: CustomSortOrder.alphabetical, },
				type: CustomSortGroupType.MatchAll
			}, {
				exactSuffix: "def!",
				sorting: { order: CustomSortOrder.alphabeticalReverse, },
				type: CustomSortGroupType.ExactSuffix,
				combineWithIdx: 2
			}, {
				exactText: "Hello :-)",
				sorting: { order: CustomSortOrder.alphabeticalReverse, },
				type: CustomSortGroupType.ExactName,
				priority: 1,
				combineWithIdx: 2
			}, {
				sorting: { order: CustomSortOrder.alphabetical, },
				type: CustomSortGroupType.Outsiders
			}],
			outsidersGroupIdx: 4,
			priorityOrder: [3,0,1,2],
			targetFoldersPaths: ['/']
		}

		// when
		const result = determineSortingGroup(file, sortSpec)

		// then
		expect(result).toEqual({
			groupIdx: 2, // Imposed by combined groups
 			isFolder: false,
			sortString: "Hello :-)",
				sortStringWithExt: "Hello :-).md",
			ctime: MOCK_TIMESTAMP + 222,
			mtime: MOCK_TIMESTAMP + 333,
			path: 'Some parent folder/Hello :-).md'
		});
	})
})

describe('sorting with cascading value providers (parsed spec, full comparator chain)', () => {
	const ctxFor = (fm: {[path: string]: {[key: string]: any}}, indexNoteBasename?: string): ProcessingContext => ({
		_mCache: {
			getCache: (path: string): CachedMetadata | undefined => fm[path] ? {frontmatter: {...fm[path], position: MockedLoc}} : undefined
		} as MetadataCache,
		plugin: { indexNoteBasename: () => indexNoteBasename } as any
	} as ProcessingContext)
	const parseSpec = (lines: Array<string>): CustomSortSpec => {
		const errorsLogger = jest.fn()
		const spec = new SortingSpecProcessor(errorsLogger).parseSortSpecFromText(['target-folder: /', ...lines], 'mock-folder', 'custom-name-note.md')?.sortSpecByPath!['/']
		expect(errorsLogger).not.toHaveBeenCalled()
		return spec!
	}
	// File names, each with optional frontmatter, in the folder 'Some parent folder' (see mockTFile)
	const sortFiles = (spec: CustomSortSpec, files: {[name: string]: {[key: string]: any}|undefined}): Array<string> => {
		const fm: {[path: string]: {[key: string]: any}} = {}
		Object.entries(files).forEach(([name, frontmatter]) => { if (frontmatter) fm[`Some parent folder/${name}.md`] = frontmatter })
		const items = Object.keys(files).map((name) => determineSortingGroup(mockTFile(name, 'md', 111, MOCK_TIMESTAMP, MOCK_TIMESTAMP), spec, ctxFor(fm)))
		return items.sort(getComparator(spec)).map((it) => it.path.substring('Some parent folder/'.length))
	}
	it('should apply the cascaded primary order of a group and then its secondary order', () => {
		const spec = parseSpec([
			'/:files',
			'  < a-z by-metadata: m1, < a-z by-metadata: s1',
			'    < by-metadata: m2, < a-z',
		])
		expect(sortFiles(spec, {
			'A': {m1: 'x', s1: '2'},
			'B': {m2: 'x', s1: '1'},
			'C': {m1: 'a'},
			'D': {},
			'E': {m2: 'x'},
		})).toEqual(['C.md', 'B.md', 'A.md', 'E.md', 'D.md'])
	})
	it('should apply the cascaded folder-level order to a group without own order', () => {
		const spec = parseSpec([
			'< a-z by-metadata: m1',
			'  < a-z',
			'/:files',
		])
		expect(sortFiles(spec, {
			'A': {m1: 'z'},
			'B': undefined,
			'C': {m1: 'a'},
		})).toEqual(['C.md', 'B.md', 'A.md'])
	})
	it('should apply the cascaded folder-level secondary order with by-sorting-symbol, also to outsiders', () => {
		const spec = parseSpec([
			'< modified, > a-z by-sorting-symbol',
			'  , > by-metadata: m1',
			'/:files Chapter \\d+ ...',
		])
		expect(sortFiles(spec, {
			'Chapter 2 intro': undefined,
			'Notes': {m1: 'aaa'},
			'Chapter 10 the end': {m1: 'zzz'},
			'Other': {m1: 'zzz'},
		})).toEqual(['Chapter 10 the end.md', 'Chapter 2 intro.md', 'Other.md', 'Notes.md'])
	})
	it('should compare values of different types from the cascade as text', () => {
		const spec = parseSpec([
			'/:files',
			'  < a-z by-metadata: m1',
			'    < a-z',
		])
		expect(sortFiles(spec, {
			'A': {m1: 10},
			'B': {m1: 5},
			'7 days': undefined,
			'C': {m1: false},
			'flat': undefined,
		})).toEqual(['B.md', '7 days.md', 'A.md', 'C.md', 'flat.md'])
	})
	it('should take the value of a cascade step from the index note of a folder first, then from the folder note', () => {
		const spec = parseSpec([
			'/folders',
			'  < a-z by-metadata: m1',
			'    < by-metadata: m2',
		])
		const fm = {
			'Alpha/Alpha.md': {m2: 'from folder note'},
			'Alpha/index.md': {m2: 'from index note'},
		}
		const folder: TFolder = mockTFolder('Alpha')
		expect(determineSortingGroup(folder, spec, ctxFor(fm, 'index')).metadataFieldValue).toBe('from index note')
		expect(determineSortingGroup(folder, spec, ctxFor(fm, 'other-index')).metadataFieldValue).toBe('from folder note')
		expect(determineSortingGroup(folder, spec, ctxFor({...fm, 'Alpha/index.md': {m1: 'm1 from index note'}}, 'index')).metadataFieldValue).toBe('m1 from index note')
	})
	it('should use the normalized number matched by a numeric sorting symbol, for files and folders', () => {
		const spec = parseSpec([
			'% Part \\d+',
			'  < a-z by-sorting-symbol',
		])
		const file = determineSortingGroup(mockTFile('Part 12', 'md', 111, MOCK_TIMESTAMP, MOCK_TIMESTAMP), spec, ctxFor({}))
		const folder = determineSortingGroup(mockTFolder('Part 3'), spec, ctxFor({}))
		expect(file.metadataFieldValue).toBe('00000012////Part 12')
		expect(folder.metadataFieldValue).toBe('00000003////Part 3')
		expect([file, folder].sort(getComparator(spec)).map((it) => it.path)).toEqual(['Part 3', 'Some parent folder/Part 12.md'])
	})
})

describe('matchGroupRegex', () => {
	it( 'should correctly handle no match', () => {
		// given
		const regExpSpec: RegExpSpec = {
			regex: /a(b)c/i
		}
		const name: string = 'Abbc'

		// when
		const [matched, matchedGroup, entireMatch] = matchGroupRegex(regExpSpec, name)

		// then
		expect(matched).toBe(false)
		expect(matchedGroup).toBeUndefined()
		expect(entireMatch).toBeUndefined()
	})
	it('should correctly handle no matching group match and normalizer absent', () => {
		// given
		const regExpSpec: RegExpSpec = {
			regex: /ab+c/i
		}
		const name: string = 'Abbbc'

		// when
		const [matched, matchedGroup, entireMatch] = matchGroupRegex(regExpSpec, name)

		// then
		expect(matched).toBe(true)
		expect(matchedGroup).toBeUndefined()
		expect(entireMatch).toBe('Abbbc')
	})
	it('should correctly handle no matching group match and normalizer present', () => {
		// given
		const regExpSpec: RegExpSpec = {
			regex: /ab+c/i,
			normalizerFn: jest.fn()
		}
		const name: string = 'Abc'

		// when
		const [matched, matchedGroup, entireMatch] = matchGroupRegex(regExpSpec, name)

		// then
		expect(matched).toBe(true)
		expect(matchedGroup).toBeUndefined()
		expect(entireMatch).toBe('Abc')
		expect(regExpSpec.normalizerFn).not.toHaveBeenCalled()
	})
	it('should correctly handle matching group match and normalizer absent', () => {
		// given
		const regExpSpec: RegExpSpec = {
			regex: /a(b+)c/i
		}
		const name: string = 'Abbbc'

		// when
		const [matched, matchedGroup, entireMatch] = matchGroupRegex(regExpSpec, name)

		// then
		expect(matched).toBe(true)
		expect(matchedGroup).toBe('bbb')
		expect(entireMatch).toBe('Abbbc')
	})
	it('should correctly handle matching group match and normalizer present', () => {
		// given
		const regExpSpec: RegExpSpec = {
			regex: /a(b+)c/i,
			normalizerFn: jest.fn((s) => `>>${s}<<`)
		}
		const name: string = 'Abc'

		// when
		const [matched, matchedGroup, entireMatch] = matchGroupRegex(regExpSpec, name)

		// then
		expect(matched).toBe(true)
		expect(matchedGroup).toBe('>>b<<')
		expect(entireMatch).toBe('Abc')
		expect(regExpSpec.normalizerFn).toHaveBeenCalledTimes(1)
	})
})

const SORT_FIRST_GOES_EARLIER: number = -1
const SORT_FIRST_GOES_LATER: number = 1
const SORT_ITEMS_ARE_EQUAL: number = 0

describe('CustomSortOrder.byMetadataFieldAlphabetical', () => {
	it('should correctly order alphabetically when metadata on both items is present', () => {
		// given
		const itemA: Partial<FolderItemForSorting> = {
			metadataFieldValue: 'A'
		}
		const itemB: Partial<FolderItemForSorting> = {
			metadataFieldValue: 'B'
		}
		const sorter: SorterFn = getSorterFnFor(CustomSortOrder.byMetadataFieldAlphabetical)

		// when
		const result1: number = sorter(itemA as FolderItemForSorting, itemB as FolderItemForSorting)
		const result2: number = sorter(itemB as FolderItemForSorting, itemA as FolderItemForSorting)

		// then
		expect(result1).toBe(SORT_FIRST_GOES_EARLIER)
		expect(result2).toBe(SORT_FIRST_GOES_LATER)
	})
	it('should correctly compare when metadata on both items is present and equal', () => {
		// given
		const itemA: Partial<FolderItemForSorting> = {
			metadataFieldValue: 'Aaa',
			sortString: 'n123'
		}
		const itemB: Partial<FolderItemForSorting> = {
			metadataFieldValue: 'Aaa',
			sortString: 'a123'
		}
		const sorter: SorterFn = getSorterFnFor(CustomSortOrder.byMetadataFieldAlphabetical)

		// when
		const result1: number = sorter(itemA as FolderItemForSorting, itemB as FolderItemForSorting)
		const result2: number = sorter(itemB as FolderItemForSorting, itemA as FolderItemForSorting)
		const result3: number = sorter(itemB as FolderItemForSorting, itemB as FolderItemForSorting)

		// then
		expect(result1).toBe(EQUAL_OR_UNCOMPARABLE)
		expect(result2).toBe(EQUAL_OR_UNCOMPARABLE)
		expect(result3).toBe(EQUAL_OR_UNCOMPARABLE)
	})
	it('should put the item with metadata earlier if the second one has no metadata ', () => {
		// given
		const itemA: Partial<FolderItemForSorting> = {
			metadataFieldValue: 'n159',
			sortString: 'n123'
		}
		const itemB: Partial<FolderItemForSorting> = {
			sortString: 'n123'
		}
		const sorter: SorterFn = getSorterFnFor(CustomSortOrder.byMetadataFieldAlphabetical)

		// when
		const result1: number = sorter(itemA as FolderItemForSorting, itemB as FolderItemForSorting)
		const result2: number = sorter(itemB as FolderItemForSorting, itemA as FolderItemForSorting)

		// then
		expect(result1).toBe(SORT_FIRST_GOES_EARLIER)
		expect(result2).toBe(SORT_FIRST_GOES_LATER)
	})
	it('should refuse comparison if no metadata on both items', () => {
		// given
		const itemA: Partial<FolderItemForSorting> = {
			sortString: 'ccc'
		}
		const itemB: Partial<FolderItemForSorting> = {
			sortString: 'ccc '
		}
		const sorter: SorterFn = getSorterFnFor(CustomSortOrder.byMetadataFieldAlphabetical)

		// when
		const result1: number = sorter(itemA as FolderItemForSorting, itemB as FolderItemForSorting)
		const result2: number = sorter(itemB as FolderItemForSorting, itemA as FolderItemForSorting)
		const result3: number = sorter(itemB as FolderItemForSorting, itemB as FolderItemForSorting)

		// then
		expect(result1).toBe(EQUAL_OR_UNCOMPARABLE)
		expect(result2).toBe(EQUAL_OR_UNCOMPARABLE)
		expect(result3).toBe(EQUAL_OR_UNCOMPARABLE)
	})
})

describe('CustomSortOrder.byMetadataFieldAlphabeticalReverse', () => {
	it('should correctly order alphabetically reverse when metadata on both items is present', () => {
		// given
		const itemA: Partial<FolderItemForSorting> = {
			metadataFieldValue: 'A'
		}
		const itemB: Partial<FolderItemForSorting> = {
			metadataFieldValue: 'B'
		}
		const sorter: SorterFn = getSorterFnFor(CustomSortOrder.byMetadataFieldAlphabeticalReverse)

		// when
		const result1: number = sorter(itemA as FolderItemForSorting, itemB as FolderItemForSorting)
		const result2: number = sorter(itemB as FolderItemForSorting, itemA as FolderItemForSorting)

		// then
		expect(result1).toBe(SORT_FIRST_GOES_LATER)
		expect(result2).toBe(SORT_FIRST_GOES_EARLIER)
	})
	it('should correctly compare when metadata on both items is present and equal', () => {
		// given
		const itemA: Partial<FolderItemForSorting> = {
			metadataFieldValue: 'Aaa',
			sortString: 'n123'
		}
		const itemB: Partial<FolderItemForSorting> = {
			metadataFieldValue: 'Aaa',
			sortString: 'a123'
		}
		const sorter: SorterFn = getSorterFnFor(CustomSortOrder.byMetadataFieldAlphabeticalReverse)

		// when
		const result1: number = sorter(itemA as FolderItemForSorting, itemB as FolderItemForSorting)
		const result2: number = sorter(itemB as FolderItemForSorting, itemA as FolderItemForSorting)
		const result3: number = sorter(itemB as FolderItemForSorting, itemB as FolderItemForSorting)

		// then
		expect(result1).toBe(EQUAL_OR_UNCOMPARABLE)
		expect(result2).toBe(EQUAL_OR_UNCOMPARABLE)
		expect(result3).toBe(EQUAL_OR_UNCOMPARABLE)
	})
	it('should put the item with metadata earlier if the second one has no metadata (reverse order)', () => {
		// given
		const itemA: Partial<FolderItemForSorting> = {
			metadataFieldValue: '15',
			sortString: 'n123'
		}
		const itemB: Partial<FolderItemForSorting> = {
			sortString: 'n123'
		}
		const sorter: SorterFn = getSorterFnFor(CustomSortOrder.byMetadataFieldAlphabeticalReverse)

		// when
		const result1: number = sorter(itemA as FolderItemForSorting, itemB as FolderItemForSorting)
		const result2: number = sorter(itemB as FolderItemForSorting, itemA as FolderItemForSorting)

		// then
		expect(result1).toBe(SORT_FIRST_GOES_EARLIER)
		expect(result2).toBe(SORT_FIRST_GOES_LATER)
	})
	it('should refrain from comparing if no metadata on both items', () => {
		// given
		const itemA: Partial<FolderItemForSorting> = {
			sortString: 'ccc'
		}
		const itemB: Partial<FolderItemForSorting> = {
			sortString: 'ccc '
		}
		const sorter: SorterFn = getSorterFnFor(CustomSortOrder.byMetadataFieldAlphabeticalReverse)

		// when
		const result1: number = sorter(itemA as FolderItemForSorting, itemB as FolderItemForSorting)
		const result2: number = sorter(itemB as FolderItemForSorting, itemA as FolderItemForSorting)
		const result3: number = sorter(itemB as FolderItemForSorting, itemB as FolderItemForSorting)

		// then
		expect(result1).toBe(EQUAL_OR_UNCOMPARABLE)
		expect(result2).toBe(EQUAL_OR_UNCOMPARABLE)
		expect(result3).toBe(EQUAL_OR_UNCOMPARABLE)
	})
})

describe('sorterByMetadataField - string metadata', () => {
	it.each([
		[true,'abc','def',-1, 'a', 'a'],
		[true,'xyz','klm',1, 'b', 'b'],
		[true,'mmm','mmm',EQUAL_OR_UNCOMPARABLE, 'c', 'c'],
		[true,'mmm','mmm',EQUAL_OR_UNCOMPARABLE, 'd', 'e'],
		[true,'mmm','mmm',EQUAL_OR_UNCOMPARABLE, 'e', 'd'],
		[true,'abc',undefined,-1, 'a','a'],
		[true,undefined,'klm',1, 'b','b'],
		[true,undefined,undefined,EQUAL_OR_UNCOMPARABLE, 'a','a'],
		[true,undefined,undefined,EQUAL_OR_UNCOMPARABLE, 'a','b'],
		[true,undefined,undefined,EQUAL_OR_UNCOMPARABLE, 'd','c'],
		[false,'abc','def',1, 'a', 'a'],
		[false,'xyz','klm',-1, 'b', 'b'],
		[false,'mmm','mmm',EQUAL_OR_UNCOMPARABLE, 'c', 'c'],
		[false,'mmm','mmm',EQUAL_OR_UNCOMPARABLE, 'd', 'e'],
		[false,'mmm','mmm',EQUAL_OR_UNCOMPARABLE, 'e', 'd'],
		[false,'abc',undefined,-1, 'a','a'],
		[false,undefined,'klm',1, 'b','b'],
		[false,undefined,undefined,EQUAL_OR_UNCOMPARABLE, 'a','a'],
		[false,undefined,undefined,EQUAL_OR_UNCOMPARABLE, 'a','b'],
		[false,undefined,undefined,EQUAL_OR_UNCOMPARABLE, 'd','c'],

	])('straight order %s, comparing %s and %s should return %s for sortStrings %s and %s',
		(straight: boolean, metadataA: string|undefined, metadataB: string|undefined, order: number, sortStringA: string, sortStringB) => {
		const sorterFn = sorterByMetadataField(!straight, undefined, CollatorCompare)
		const itemA: Partial<FolderItemForSorting> = {metadataFieldValue: metadataA, sortString: sortStringA}
		const itemB: Partial<FolderItemForSorting> = {metadataFieldValue: metadataB, sortString: sortStringB}
		const result = sorterFn(itemA as FolderItemForSorting, itemB as FolderItemForSorting)

		// then
		expect(result).toBe(order)
	})
})

describe('sorterByMetadataField - boolean metadata', () => {
	const ASC = true
	const DESC = false
	it.each([
		[ASC,true,false,1, 'a', 'a'],
		[ASC,false,true,-1, 'a', 'a'],
		[DESC,true,false,-1, 'a', 'a'],
		[DESC,false,true,1, 'a', 'a'],
		[ASC,true,undefined,-1, 'a', 'a'],
		[ASC,false,undefined,-1, 'a', 'a'],
		[DESC,true,undefined,-1, 'a', 'a'],
		[DESC,false,undefined,-1, 'a', 'a'],
		[ASC,undefined,true,1, 'a', 'a'],
		[ASC,undefined,false,1, 'a', 'a'],
		[DESC,undefined,true,1, 'a', 'a'],
		[DESC,undefined,false,1, 'a', 'a'],
		[ASC,true,true,EQUAL_OR_UNCOMPARABLE, 'a', 'b'],
		[ASC,false,false,EQUAL_OR_UNCOMPARABLE, 'a', 'b'],
		[DESC,true,true,EQUAL_OR_UNCOMPARABLE, 'a', 'b'],
		[DESC,false,false,EQUAL_OR_UNCOMPARABLE, 'a', 'b'],
		[ASC,true,'false',1, 'a', 'a'],
		[ASC,'false',true,-1, 'a', 'a'],
		[DESC,true,'false',-1, 'a', 'a'],
		[DESC,'false',true,1, 'a', 'a'],
		[ASC,'true',false,1, 'a', 'a'],
		[ASC,false,'true',-1, 'a', 'a'],
		[DESC,'true',false,-1, 'a', 'a'],
		[DESC,false,'true',1, 'a', 'a'],
		[ASC,true,'true',EQUAL_OR_UNCOMPARABLE, 'a', 'b'],
		[ASC,'false',false,EQUAL_OR_UNCOMPARABLE, 'a', 'b'],
		[DESC,'true',true,EQUAL_OR_UNCOMPARABLE, 'a', 'b'],
		[DESC,false,'false',EQUAL_OR_UNCOMPARABLE, 'a', 'b'],

	])('straight order %s, comparing %s and %s should return %s for sortStrings %s and %s',
		(straight: boolean, metadataA: boolean|string|undefined, metadataB: boolean|string|undefined, order: number, sortStringA: string, sortStringB) => {
			const sorterFn = sorterByMetadataField(!straight, undefined, CollatorCompare)
			const itemA: Partial<FolderItemForSorting> = {metadataFieldValue: metadataA as any, sortString: sortStringA}
			const itemB: Partial<FolderItemForSorting> = {metadataFieldValue: metadataB as any, sortString: sortStringB}
			const result = sorterFn(itemA as FolderItemForSorting, itemB as FolderItemForSorting)

			// then
			expect(result).toBe(order)
		})
})

describe('sorterByBookmarkOrder', () => {
	it.each([
		[true,10,20,-1, 'a', 'a'],
		[true,20,10,1, 'b', 'b'],
		[true,30,30,0, 'c', 'c'],   // not possible in reality - each bookmark order is unique by definition - covered for clarity
		[true,1,1,0, 'd', 'e'],     //     ----//----
		[true,2,2,0, 'e', 'd'],     //     ----//----
		[true,3,undefined,-1, 'a','a'],
		[true,undefined,4,1, 'b','b'],
		[true,undefined,undefined,0, 'a','a'],
		[true,undefined,undefined,0, 'a','b'],
		[true,undefined,undefined,0, 'd','c'],
		[false,10,20,1, 'a', 'a'],
		[false,20,10,-1, 'b', 'b'],
		[false,30,30,0, 'c', 'c'],    // not possible in reality - each bookmark order is unique by definition - covered for clarity
		[false,1,1,0, 'd', 'e'],      //    ------//-----
		[false,2,2,0, 'e', 'd'],     //    ------//-----
		[false,3,undefined,-1, 'a','a'],
		[false,undefined,4,1, 'b','b'],
		[false,undefined,undefined,0, 'a','a'],
		[false,undefined,undefined,0, 'a','b'],
		[false,undefined,undefined,0, 'd','c'],

	])('straight order %s, comparing %s and %s should return %s for sortStrings %s and %s',
		(straight: boolean, bookmarkA: number|undefined, bookmarkB: number|undefined, order: number, sortStringA: string, sortStringB) => {
			const sorterFn = sorterByBookmarkOrder(!straight)
			const itemA: Partial<FolderItemForSorting> = {bookmarkedIdx: bookmarkA, sortString: sortStringA}
			const itemB: Partial<FolderItemForSorting> = {bookmarkedIdx: bookmarkB, sortString: sortStringB}
			const result = sorterFn(itemA as FolderItemForSorting, itemB as FolderItemForSorting)
			const normalizedResult = result < 0 ? -1 : ((result > 0) ? 1 : result)

			// then
			expect(normalizedResult).toBe(order)
		})
})

const OLDER_TIME: number = 1000000
const NEWER_TIME: number = OLDER_TIME + 1000
const EOU: number =  EQUAL_OR_UNCOMPARABLE

describe('sorterByFolderMDate', () => {
	it.each([
		[DEFAULT_FOLDER_MTIME, DEFAULT_FOLDER_MTIME, EOU, EOU, EOU, EOU],
		[OLDER_TIME, OLDER_TIME, EOU, EOU, EOU, EOU],
		[OLDER_TIME, NEWER_TIME, -1, 1, 1, -1],
		[DEFAULT_FOLDER_MTIME, NEWER_TIME, 1, -1, 1, -1],
		[NEWER_TIME, DEFAULT_FOLDER_MTIME, -1, 1, -1, 1]
	])('comparing %s and %s should return %s (reversed params %s) and %s for reverse order (and %s for reversed order reversed params)',
		(dateA: number, dateB: number, orderStraight: number, orderStraightRevParams: number, orderReverse: number, orderReverseRevParams: number) => {
			const sorterFnStraight = sorterByFolderMDate()
			const sorterFnReverse = sorterByFolderMDate(true)
			const itemA: Partial<FolderItemForSorting> = {mtime: dateA}
			const itemB: Partial<FolderItemForSorting> = {mtime: dateB}
			const resultS1 = sorterFnStraight(itemA as FolderItemForSorting, itemB as FolderItemForSorting)
			const resultS2 = sorterFnStraight(itemB as FolderItemForSorting, itemA as FolderItemForSorting)
			const resultR1 = sorterFnReverse(itemA as FolderItemForSorting, itemB as FolderItemForSorting)
			const resultR2 = sorterFnReverse(itemB as FolderItemForSorting, itemA as FolderItemForSorting)

			const normalizedResultS1 = resultS1 < 0 ? -1 : ((resultS1 > 0) ? 1 : resultS1)
			const normalizedResultS2 = resultS2 < 0 ? -1 : ((resultS2 > 0) ? 1 : resultS2)
			const normalizedResultR1 = resultR1 < 0 ? -1 : ((resultR1 > 0) ? 1 : resultR1)
			const normalizedResultR2 = resultR2 < 0 ? -1 : ((resultR2 > 0) ? 1 : resultR2)

			// then
			expect(normalizedResultS1).toBe(orderStraight)
			expect(normalizedResultS2).toBe(orderStraightRevParams)
			expect(normalizedResultR1).toBe(orderReverse)
			expect(normalizedResultR2).toBe(orderReverseRevParams)
		})
})

describe('sorterByFolderCDate', () => {
	it.each([
		[DEFAULT_FOLDER_CTIME, DEFAULT_FOLDER_CTIME, EOU, EOU, EOU, EOU],
		[OLDER_TIME, OLDER_TIME, EOU, EOU, EOU, EOU],
		[OLDER_TIME, NEWER_TIME, -1, 1, 1, -1],
		[DEFAULT_FOLDER_CTIME, NEWER_TIME, 1, -1, 1, -1],
		[NEWER_TIME, DEFAULT_FOLDER_CTIME, -1, 1, -1, 1]
	])('comparing %s and %s should return %s (reversed params %s) and %s for reverse order (and %s for reversed order reversed params)',
		(dateA: number, dateB: number, orderStraight: number, orderStraightRevParams: number, orderReverse: number, orderReverseRevParams: number) => {
			const sorterFnStraight = sorterByFolderCDate()
			const sorterFnReverse = sorterByFolderCDate(true)
			const itemA: Partial<FolderItemForSorting> = {ctime: dateA}
			const itemB: Partial<FolderItemForSorting> = {ctime: dateB}
			const resultS1 = sorterFnStraight(itemA as FolderItemForSorting, itemB as FolderItemForSorting)
			const resultS2 = sorterFnStraight(itemB as FolderItemForSorting, itemA as FolderItemForSorting)
			const resultR1 = sorterFnReverse(itemA as FolderItemForSorting, itemB as FolderItemForSorting)
			const resultR2 = sorterFnReverse(itemB as FolderItemForSorting, itemA as FolderItemForSorting)

			const normalizedResultS1 = resultS1 < 0 ? -1 : ((resultS1 > 0) ? 1 : resultS1)
			const normalizedResultS2 = resultS2 < 0 ? -1 : ((resultS2 > 0) ? 1 : resultS2)
			const normalizedResultR1 = resultR1 < 0 ? -1 : ((resultR1 > 0) ? 1 : resultR1)
			const normalizedResultR2 = resultR2 < 0 ? -1 : ((resultR2 > 0) ? 1 : resultR2)

			// then
			expect(normalizedResultS1).toBe(orderStraight)
			expect(normalizedResultS2).toBe(orderStraightRevParams)
			expect(normalizedResultR1).toBe(orderReverse)
			expect(normalizedResultR2).toBe(orderReverseRevParams)
		})
})

describe('fileGoesFirstWhenSameBasenameAsFolder', () => {
	const file = 'file'
	const folder = 'folder'
	it.each([
			// main scenario - file goes first unconditionally before folder with the same name
		[0, file, folder, -1, 1],
		[0, folder, file, 1, -1],
			// Not possible - two folders with the same name - the test only documents the behavior for clarity
		[0, folder, folder, 0, 0],
			// Realistic yet useless - two files with the same basename,
		[0, file, file, 0, 0],
			// Obvious cases - text compare returned !== 0, simply pass through
		[1, file, file, 1, 1],
		[1, file, folder, 1, 1],
		[1, folder, file, 1, 1],
		[1, folder, folder, 1, 1],
		[-1, file, file, -1, -1],
		[-1, file, folder, -1, -1],
		[-1, folder, file, -1, -1],
		[-1, folder, folder, -1, -1],
	])('text compare %s of %s %s gives %s (files first) and %s (folders first)',
		(textCompare: number, aIsFolder: string, bIsFolder: string, filePreferredOder: number, folderPreferredOrder: number) => {
			// given
			const a: Partial<FolderItemForSorting> = { isFolder: aIsFolder === folder }
			const b: Partial<FolderItemForSorting> = { isFolder: bIsFolder === folder }

			const resultFilePreferred: number = _unitTests.fileGoesFirstWhenSameBasenameAsFolder(textCompare, a as FolderItemForSorting, b as FolderItemForSorting)
			const resultFolderPreferred: number = _unitTests.folderGoesFirstWhenSameBasenameAsFolder(textCompare, a as FolderItemForSorting, b as FolderItemForSorting)

			// then
			expect(resultFilePreferred).toBe(filePreferredOder)
			expect(resultFolderPreferred).toBe(folderPreferredOrder)
		})
})

describe('sorting by metadata with unicode orders', () => {
	// The same metadata value at every sorting level, to verify each level reads its own value
	const item = (v: any): FolderItemForSorting => ({
		sortString: `item ${v}`,
		metadataFieldValue: v,
		metadataFieldValueSecondary: v,
		metadataFieldValueForDerived: v,
		metadataFieldValueForDerivedSecondary: v
	} as FolderItemForSorting)
	const LEVELS = [SortingLevelId.forPrimary, SortingLevelId.forSecondary, SortingLevelId.forDerivedPrimary, SortingLevelId.forDerivedSecondary]
	const sortedValues = (values: Array<any>, order: CustomSortOrder, level: SortingLevelId): Array<any> =>
		values.map(item).sort(getSorterFnFor(order, undefined, level)).map((it) => it.metadataFieldValue)

	describe.each(LEVELS)('at sorting level %s', (level: SortingLevelId) => {
		it('vsc-unicode - code point order of the text representation, items without the metadata last', () => {
			const values = ['b', undefined, 'Part 2', 'B', 9, 'a', '_x', 'Part 10', 'A', 10, true]
			expect(sortedValues(values, CustomSortOrder.byMetadataFieldVscUnicode, level))
				.toEqual([10, 9, 'A', 'B', 'Part 10', 'Part 2', '_x', 'a', 'b', true, undefined])
		})
		it('vsc-unicode reverse - items without the metadata last', () => {
			const values = ['b', undefined, 'Part 2', 'B', 9, 'a', '_x', 'Part 10', 'A', 10, true]
			expect(sortedValues(values, CustomSortOrder.byMetadataFieldVscUnicodeReverse, level))
				.toEqual([true, 'b', 'a', '_x', 'Part 2', 'Part 10', 'B', 'A', 9, 10, undefined])
		})
		it('vsc-unicode-natural - digit runs compared numerically, case insensitive, items without the metadata last', () => {
			const values = ['b', undefined, 'Part 10', 'A', 10, 'Part 2', 9, 'c']
			expect(sortedValues(values, CustomSortOrder.byMetadataFieldVscUnicodeNatural, level))
				.toEqual([9, 10, 'A', 'b', 'c', 'Part 2', 'Part 10', undefined])
		})
		it('vsc-unicode-natural reverse - items without the metadata last', () => {
			const values = ['b', undefined, 'Part 10', 'A', 10, 'Part 2', 9, 'c']
			expect(sortedValues(values, CustomSortOrder.byMetadataFieldVscUnicodeNaturalReverse, level))
				.toEqual(['Part 10', 'Part 2', 'c', 'b', 'A', 10, 9, undefined])
		})
	})

	it('the unicode orders differ from a-z for the same values', () => {
		const values = ['b', 'B', 'a', 'Part 10', 'Part 2']
		expect(sortedValues(['b', 'C', 'a'], CustomSortOrder.byMetadataFieldAlphabetical, SortingLevelId.forPrimary)).toEqual(['a', 'b', 'C'])
		expect(sortedValues(['b', 'C', 'a'], CustomSortOrder.byMetadataFieldVscUnicode, SortingLevelId.forPrimary)).toEqual(['C', 'a', 'b'])
		expect(sortedValues(values, CustomSortOrder.byMetadataFieldVscUnicode, SortingLevelId.forPrimary)).toEqual(['B', 'Part 10', 'Part 2', 'a', 'b'])
	})

	it('should read the metadata (with the default value) for the unicode orders', () => {
		const file: TFile = mockTFile('References', 'md', 111, MOCK_TIMESTAMP + 222, MOCK_TIMESTAMP + 333);
		const sortSpec: CustomSortSpec = {
			targetFoldersPaths: ['/'],
			groups: [{
				type: CustomSortGroupType.ExactPrefix,
				exactPrefix: 'Ref',
				sorting: {order: CustomSortOrder.byMetadataFieldVscUnicode, byMetadata: 'mdata-1'},
				secondarySorting: {order: CustomSortOrder.byMetadataFieldVscUnicodeReverse, byMetadata: 'mdata-2', metadataDefaultValue: 'def 2'},
			}],
			defaultSorting: {order: CustomSortOrder.byMetadataFieldVscUnicodeNatural, byMetadata: 'mdata-3'},
			defaultSecondarySorting: {order: CustomSortOrder.byMetadataFieldVscUnicodeNaturalReverse, byMetadata: 'mdata-4', metadataDefaultValue: 'def 4'},
		}
		const ctx: Partial<ProcessingContext> = {
			_mCache: {
				getCache: function (path: string): CachedMetadata | undefined {
					return {
						'Some parent folder/References.md': {
							frontmatter: {
								'mdata-1': 'value 1',
								'mdata-3': 'value 3',
								position: MockedLoc
							}
						}
					}[path]
				}
			} as MetadataCache
		}
		const result = determineSortingGroup(file, sortSpec, ctx as ProcessingContext)
		expect(result.metadataFieldValue).toBe('value 1')
		expect(result.metadataFieldValueSecondary).toBe('def 2')
		expect(result.metadataFieldValueForDerived).toBe('value 3')
		expect(result.metadataFieldValueForDerivedSecondary).toBe('def 4')
	})
})

describe('ExcelBase26Compare', () => {
	const sign = (n: number) => n < 0 ? -1 : (n > 0 ? 1 : 0)
	it.each([
		['a', 'b', -1],
		['z', 'aa', -1],      // shorter goes first
		['zz', 'aaa', -1],
		['aa', 'ab', -1],
		['az', 'ba', -1],
		['zzz', 'aaa', 1],
		['b', 'a', 1],
		['a', 'a', 0],
		['A', 'a', 0],        // case-insensitive
		['Ab', 'aB', 0],
		['abc', 'abcd', 0],   // characters after the 3rd have no influence
		['abcz', 'abca', 0],
		['abcd', 'abd', -1],  // only 'abc' vs 'abd' compared
		['zzzz', 'aaaa', 1],
		['', 'a', -1],
		['', '', 0],
		['a1', 'aa', -1],     // characters other than letters count, compared as with true a-z
		['b', 'a1', -1],
		['1', 'a', -1],
	])('comparing >%s< and >%s< should give %s', (a: string, b: string, expected: number) => {
		expect(sign(ExcelBase26Compare(a, b))).toBe(expected)
		expect(sign(ExcelBase26Compare(b, a))).toBe(-expected || 0)
	})
	it('should order the Excel column names', () => {
		const names = ['aaa', 'B', 'ZZ', 'a', 'Aa', 'zzz', 'z', 'ab', 'AAB', 'ba']
		expect([...names].sort(ExcelBase26Compare)).toEqual(['a', 'B', 'z', 'Aa', 'ab', 'ba', 'ZZ', 'aaa', 'AAB', 'zzz'])
	})
})

describe('sorting with excel-base26 order', () => {
	const item = (name: string, v?: any): FolderItemForSorting => ({
		sortString: name,
		sortStringWithExt: `${name}.md`,
		metadataFieldValue: v,
		metadataFieldValueSecondary: v,
		metadataFieldValueForDerived: v,
		metadataFieldValueForDerivedSecondary: v
	} as FolderItemForSorting)
	it('should sort item names, ascending and descending', () => {
		const items = ['c', 'AB', 'b', 'zz', 'Aaa'].map((n) => item(n))
		expect([...items].sort(getSorterFnFor(CustomSortOrder.excelBase26)).map((it) => it.sortString))
			.toEqual(['b', 'c', 'AB', 'zz', 'Aaa'])
		expect([...items].sort(getSorterFnFor(CustomSortOrder.excelBase26Reverse)).map((it) => it.sortString))
			.toEqual(['Aaa', 'zz', 'AB', 'c', 'b'])
	})
	it.each([SortingLevelId.forPrimary, SortingLevelId.forSecondary, SortingLevelId.forDerivedPrimary, SortingLevelId.forDerivedSecondary])
	('should sort by metadata at sorting level %s, items without the metadata last', (level: SortingLevelId) => {
		const items = [item('n1', 'zz'), item('n2', undefined), item('n3', 'B'), item('n4', 'aa'), item('n5', 'col a')]
		expect([...items].sort(getSorterFnFor(CustomSortOrder.byMetadataFieldExcelBase26, undefined, level)).map((it) => it.sortString))
			.toEqual(['n3', 'n4', 'n1', 'n5', 'n2'])
		expect([...items].sort(getSorterFnFor(CustomSortOrder.byMetadataFieldExcelBase26Reverse, undefined, level)).map((it) => it.sortString))
			.toEqual(['n5', 'n1', 'n4', 'n3', 'n2'])
	})
})
