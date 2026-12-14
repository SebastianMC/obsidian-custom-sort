import {CustomSortOrder} from "./custom-sort-types";

// The orders which compare the title with the file extension, relevant to the title and by-sorting-symbol values
//    in the by-metadata: sorting and its cascade
export const OrdersOfTitleWithFileExt: Set<CustomSortOrder> = new Set<CustomSortOrder>([
	CustomSortOrder.alphabeticalWithFileExt,
	CustomSortOrder.alphabeticalReverseWithFileExt,
	CustomSortOrder.trueAlphabeticalWithFileExt,
	CustomSortOrder.trueAlphabeticalReverseWithFileExt,
	CustomSortOrder.vscUnicodeNatural,
	CustomSortOrder.vscUnicodeNaturalReverse,
])
