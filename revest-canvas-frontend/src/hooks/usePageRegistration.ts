import { useEffect, useRef } from 'react';
import { usePageContext } from '../contexts/PageContext';

/**
 * Custom hook to handle page registration and cleanup
 * Prevents duplicate registrations and manages lifecycle properly
 */
export const usePageRegistration = (pageId: string) => {
    const { addPage, removePage, getPageNumber } = usePageContext();
    const isRegisteredRef = useRef(false);

    useEffect(() => {
        // Only register if not already registered
        if (pageId && !isRegisteredRef.current) {
            addPage(pageId);
            isRegisteredRef.current = true;
        }

        // Cleanup function
        return () => {
            if (pageId && isRegisteredRef.current) {
                removePage(pageId);
                isRegisteredRef.current = false;
            }
        };
    }, [pageId, addPage, removePage]);

    // Get the current page number
    const pageNumber = getPageNumber(pageId);

    return {
        pageNumber,
        isRegistered: isRegisteredRef.current
    };
};
