import { useNode } from '@craftjs/core';
import { useEffect, useRef } from 'react';

/**
 * Custom hook to detect page changes and position updates
 */
export const usePageEvents = (onPageChange?: (pageData: any) => void) => {
    const { id, isHovered, isSelected } = useNode((node) => ({
        id: node.id,
        isHovered: node.events.hovered,
        isSelected: node.events.selected
    }));

    const prevPropsRef = useRef<any>(null);
    const prevPositionRef = useRef<{ x: number; y: number } | null>(null);

    useEffect(() => {
        // This effect will run when the component mounts or when dependencies change
        // We can add more sophisticated change detection here
        if (onPageChange) {
            onPageChange({
                id,
                isHovered,
                isSelected,
                timestamp: Date.now()
            });
        }
    }, [id, isHovered, isSelected, onPageChange]);

    return {
        id,
        isHovered,
        isSelected
    };
};

/**
 * Hook to detect page position changes
 */
export const usePagePosition = (onPositionChange?: (position: { x: number; y: number }) => void) => {
    const positionRef = useRef<{ x: number; y: number } | null>(null);

    useEffect(() => {
        // This is a placeholder for position change detection
        // In a real implementation, you would listen to drag events or use ResizeObserver
        const handlePositionChange = (event: any) => {
            if (onPositionChange && event.detail) {
                onPositionChange(event.detail);
            }
        };

        // Listen for custom position change events
        window.addEventListener('pagePositionChange', handlePositionChange);

        return () => {
            window.removeEventListener('pagePositionChange', handlePositionChange);
        };
    }, [onPositionChange]);

    return positionRef.current;
};
