"use client";

import React, { createContext, ReactNode, useCallback, useContext, useState } from 'react';

interface PageInfo {
    id: string;
    pageNumber: number;
    position: number;
}

interface PageContextType {
    pages: PageInfo[];
    addPage: (id: string) => void;
    removePage: (id: string) => void;
    updatePageOrder: (id: string, newPosition: number) => void;
    getPageNumber: (id: string) => number;
    reorderPages: () => void;
}

const PageContext = createContext<PageContextType | undefined>(undefined);

export const usePageContext = () => {
    const context = useContext(PageContext);
    if (!context) {
        throw new Error('usePageContext must be used within a PageProvider');
    }
    return context;
};

interface PageProviderProps {
    children: ReactNode;
}

export const PageProvider: React.FC<PageProviderProps> = ({ children }) => {
    const [pages, setPages] = useState<PageInfo[]>([]);

    const addPage = useCallback((id: string) => {
        setPages(prev => {
            // Check if page already exists
            const existingPage = prev.find(page => page.id === id);
            if (existingPage) {
                return prev; // Don't add if already exists
            }

            const newPage: PageInfo = {
                id,
                pageNumber: prev.length + 1,
                position: prev.length
            };
            return [...prev, newPage];
        });
    }, []);

    const removePage = useCallback((id: string) => {
        setPages(prev => {
            const filtered = prev.filter(page => page.id !== id);
            // Reorder page numbers after removal
            return filtered.map((page, index) => ({
                ...page,
                pageNumber: index + 1,
                position: index
            }));
        });
    }, []);

    const updatePageOrder = useCallback((id: string, newPosition: number) => {
        setPages(prev => {
            const pageIndex = prev.findIndex(page => page.id === id);
            if (pageIndex === -1) return prev;

            const updatedPages = [...prev];
            const [movedPage] = updatedPages.splice(pageIndex, 1);
            updatedPages.splice(newPosition, 0, movedPage);

            // Update page numbers based on new order
            return updatedPages.map((page, index) => ({
                ...page,
                pageNumber: index + 1,
                position: index
            }));
        });
    }, []);

    const getPageNumber = useCallback((id: string) => {
        const page = pages.find(p => p.id === id);
        return page ? page.pageNumber : 1;
    }, [pages]);

    const reorderPages = useCallback(() => {
        setPages(prev => {
            const sorted = [...prev].sort((a, b) => a.position - b.position);
            return sorted.map((page, index) => ({
                ...page,
                pageNumber: index + 1,
                position: index
            }));
        });
    }, []);

    const value: PageContextType = {
        pages,
        addPage,
        removePage,
        updatePageOrder,
        getPageNumber,
        reorderPages
    };

    return (
        <PageContext.Provider value={value}>
            {children}
        </PageContext.Provider>
    );
};
