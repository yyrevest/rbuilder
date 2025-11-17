/**
 * Utility functions for page management and numbering
 */

/**
 * Calculate page number based on the page's position within a document
 * This is a placeholder for future implementation of dynamic page numbering
 */
export const calculatePageNumber = (pageIndex: number): number => {
    return pageIndex + 1;
};

/**
 * Get page size presets
 */
export const PAGE_SIZES = {
    A4: { width: 794, height: 1123 },
    Letter: { width: 612, height: 792 },
    A5: { width: 595, height: 842 }
} as const;

/**
 * Default page properties
 */
export const DEFAULT_PAGE_PROPS = {
    backgroundColor: "#fff",
    pt: 20,
    pr: 20,
    pb: 20,
    pl: 20,
    pageWidth: 794,
    pageHeight: 1123
} as const;

/**
 * Default document properties
 */
export const DEFAULT_DOCUMENT_PROPS = {
    ...DEFAULT_PAGE_PROPS,
    documentName: "Untitled Document"
} as const;
