"use client";

import { useEditor } from "@craftjs/core";
import { useEffect, useRef } from "react";

/**
 * Automatically selects all tables that share the same `tableGroupId`
 * when any one of them is selected.
 */
export const TableSelectionHandler = () => {
    const editor = useEditor((state) => ({
        selected: state.events.selected,
    }));

    const { query, selected } = editor;

    const processingRef = useRef(false);
    const updatingSelectionRef = useRef(false);
    const firstSelectionDoneRef = useRef(false); // 👈 handles first-time flicker
    const lastSelectedRef = useRef<string>("");

    // --- Utility helpers ---
    const isTableNode = (node: any): boolean => {
        if (!node?.data) return false;
        const name =
            node.data.custom?.displayName || node.data.displayName || node.data.name;
        return name === "Table";
    };

    const getTableGroupId = (node: any): string | undefined =>
        node?.data?.props?.tableGroupId;

    const getRelatedTableIds = (tableGroupId: string, currentId: string): string[] => {
        const allNodes = query.getNodes();
        return Object.keys(allNodes).filter((nodeId) => {
            const node = allNodes[nodeId];
            return (
                isTableNode(node) &&
                (nodeId === currentId || getTableGroupId(node) === tableGroupId)
            );
        });
    };

    const updateSelection = (newIds: string[]) => {
        const store = (editor as any).store;
        if (!store?.getState || !store?.actions?.setState) return;

        const state = store.getState();
        const currentSelected = state.events?.selected || new Set();
        const allAlreadySelected = newIds.every((id) => currentSelected.has(id));
        if (allAlreadySelected) return;

        const updatedSelected = new Set([...currentSelected, ...newIds]);

        updatingSelectionRef.current = true;
        store.actions.setState((s: any) => {
            s.events.selected = updatedSelected;
        });
        updatingSelectionRef.current = false;
    };

    // --- Main logic ---
    useEffect(() => {
        if (updatingSelectionRef.current) return;

        const selectedArray = Array.from(selected);
        const currentId = selectedArray[0] as string | undefined;

        if (!currentId) {
            processingRef.current = false;
            updatingSelectionRef.current = false;
            return;
        }

        // Run only when a single table is selected
        if (selected.size === 1 && !processingRef.current) {
            processingRef.current = true;

            try {
                const node = query.node(currentId).get();
                if (!isTableNode(node)) {
                    lastSelectedRef.current = currentId;
                    return;
                }

                const tableGroupId = getTableGroupId(node);
                if (!tableGroupId) {
                    lastSelectedRef.current = currentId;
                    return;
                }

                const relatedIds = getRelatedTableIds(tableGroupId, currentId);

                if (relatedIds.length > 1) {
                    if (!firstSelectionDoneRef.current) {
                        // 👇 wait one microtask before applying selection the first time
                        firstSelectionDoneRef.current = true;
                        setTimeout(() => updateSelection(relatedIds), 0);
                    } else {
                        updateSelection(relatedIds);
                    }
                }

                lastSelectedRef.current = currentId;
            } catch (err) {
                console.error("[TableSelectionHandler] Error:", err);
            } finally {
                processingRef.current = false;
            }
        }

        if (selected.size === 0) {
            processingRef.current = false;
            updatingSelectionRef.current = false;
        }
    }, [selected, query, editor]);

    return null;
};
