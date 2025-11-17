import { useEditor } from "@craftjs/core";
import { useMemo } from "react";

/**
 * Custom hook to calculate page numbers dynamically based on Craft.js editor state
 * This replaces the context-based approach with a more robust Query API solution
 */
export const usePageNumber = (id: string) => {
    const { nodes } = useEditor((state) => {
        // Extract relevant parts of the state to trigger updates
        const node = state.nodes[id];
        const parentId = node?.data?.parent;
        const parentNode = parentId ? state.nodes[parentId] : null;
        const siblings = parentNode?.data?.nodes || [];
        return {
            nodes: state.nodes // Include nodes to ensure updates on structure changes
        };
    });

    const pageNumber = useMemo(() => {
        try {
            const node = nodes[id];
            if (!node) return 1;

            const parentId = node.data.parent;
            if (!parentId) return 1;

            const parentNode = nodes[parentId];
            if (!parentNode) return 1;

            // Get all child nodes from the parent
            const siblings = parentNode.data.nodes || [];

            // Filter only Page components
            const pageSiblings = siblings.filter((childId: string) => {
                const child = nodes[childId];
                if (!child?.data) return false;

                // Check if the component is a Page by checking the custom displayName
                return child.data.custom?.displayName === "Page";
            });

            // Find the index of current page in the filtered list
            const index = pageSiblings.indexOf(id);
            return index >= 0 ? index + 1 : 1;
        } catch (error) {
            if (process.env.NODE_ENV === 'development') {
                console.warn('Error calculating page number:', error);
            }
            return 1;
        }
    }, [nodes, id]);

    return pageNumber;
};
