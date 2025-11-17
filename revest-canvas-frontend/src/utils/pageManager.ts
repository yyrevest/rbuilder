/**
 * Page management utilities for handling page order and indexing
 */

export interface PageData {
    id: string;
    pageNumber: number;
    position: number;
    props?: any;
}

/**
 * Calculate page number based on position in document
 */
export const calculatePageNumber = (pages: PageData[], targetId: string): number => {
    const sortedPages = [...pages].sort((a, b) => a.position - b.position);
    const targetIndex = sortedPages.findIndex(page => page.id === targetId);
    return targetIndex + 1;
};

/**
 * Reorder pages and update their numbers
 */
export const reorderPages = (pages: PageData[]): PageData[] => {
    const sortedPages = [...pages].sort((a, b) => a.position - b.position);
    return sortedPages.map((page, index) => ({
        ...page,
        pageNumber: index + 1,
        position: index
    }));
};

/**
 * Move a page to a new position
 */
export const movePage = (pages: PageData[], pageId: string, newPosition: number): PageData[] => {
    const pageIndex = pages.findIndex(page => page.id === pageId);
    if (pageIndex === -1) return pages;

    const updatedPages = [...pages];
    const [movedPage] = updatedPages.splice(pageIndex, 1);
    updatedPages.splice(newPosition, 0, movedPage);

    return reorderPages(updatedPages);
};

/**
 * Add a new page to the document
 */
export const addPage = (pages: PageData[], newPage: Omit<PageData, 'pageNumber' | 'position'>): PageData[] => {
    const newPageData: PageData = {
        ...newPage,
        pageNumber: pages.length + 1,
        position: pages.length
    };
    return [...pages, newPageData];
};

/**
 * Remove a page from the document
 */
export const removePage = (pages: PageData[], pageId: string): PageData[] => {
    const filteredPages = pages.filter(page => page.id !== pageId);
    return reorderPages(filteredPages);
};

/**
 * Get page by ID
 */
export const getPageById = (pages: PageData[], pageId: string): PageData | undefined => {
    return pages.find(page => page.id === pageId);
};

/**
 * Get pages in order
 */
export const getPagesInOrder = (pages: PageData[]): PageData[] => {
    return [...pages].sort((a, b) => a.position - b.position);
};
