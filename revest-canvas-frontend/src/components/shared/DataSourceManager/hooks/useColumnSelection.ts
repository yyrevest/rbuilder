import { useCallback, useState } from "react";
import { ColumnData } from "../types";

/**
 * Hook to manage column selection state and operations
 *
 * @param initialColumns - Optional initial set of columns to select
 * @param onSave - Optional callback function to execute when saving column selections
 * @returns Object containing column selection state and handlers
 */
export const useColumnSelection = (
    initialColumns?: string[],
    onSave?: (selectedColumns: string[]) => void | Promise<void>
) => {
    const [selectedColumns, setSelectedColumns] = useState<Set<string>>(
        initialColumns ? new Set(initialColumns) : new Set()
    );
    const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);

    /**
     * Toggle the selection state of a single column
     */
    const toggleColumnSelection = useCallback((column: string) => {
        setSelectedColumns(prev => {
            const newSelected = new Set(prev);
            if (newSelected.has(column)) {
                newSelected.delete(column);
            } else {
                newSelected.add(column);
            }
            return newSelected;
        });
    }, []);

    /**
     * Select all available columns
     */
    const selectAllColumns = useCallback((allColumns: string[]) => {
        setSelectedColumns(new Set(allColumns));
    }, []);

    /**
     * Deselect all columns
     */
    const deselectAllColumns = useCallback(() => {
        setSelectedColumns(new Set());
    }, []);

    /**
     * Update selected columns to a new set
     */
    const setSelectedColumnsDirectly = useCallback((columns: string[] | Set<string>) => {
        setSelectedColumns(columns instanceof Set ? columns : new Set(columns));
    }, []);

    /**
     * Toggle the column selector open/closed state
     */
    const toggleColumnSelector = useCallback(() => {
        setIsColumnSelectorOpen(prev => !prev);
    }, []);

    /**
     * Open the column selector
     */
    const openColumnSelector = useCallback(() => {
        setIsColumnSelectorOpen(true);
    }, []);

    /**
     * Close the column selector
     */
    const closeColumnSelector = useCallback(() => {
        setIsColumnSelectorOpen(false);
    }, []);

    /**
     * Handle saving column selections
     * If onSave callback is provided, it will be called with the selected columns
     */
    const handleSaveColumns = useCallback(async () => {
        if (onSave) {
            const selectedColumnsArray = Array.from(selectedColumns);
            await onSave(selectedColumnsArray);
        }
        setIsColumnSelectorOpen(false);
    }, [selectedColumns, onSave]);

    /**
     * Get selected columns as an array
     */
    const getSelectedColumnsArray = useCallback(() => {
        return Array.from(selectedColumns);
    }, [selectedColumns]);

    /**
     * Check if a column is selected
     */
    const isColumnSelected = useCallback((column: string) => {
        return selectedColumns.has(column);
    }, [selectedColumns]);

    /**
     * Check if all columns are selected
     */
    const areAllColumnsSelected = useCallback((allColumns: string[]) => {
        return allColumns.length > 0 &&
            allColumns.every(col => selectedColumns.has(col)) &&
            selectedColumns.size === allColumns.length;
    }, [selectedColumns]);

    /**
     * Check if no columns are selected
     */
    const areNoColumnsSelected = useCallback(() => {
        return selectedColumns.size === 0;
    }, [selectedColumns]);

    /**
     * Apply column selection to data (filter columns and rows)
     */
    const applyColumnSelectionToData = useCallback((data: ColumnData | null): ColumnData | null => {
        if (!data) return null;

        const selectedColumnsArray = Array.from(selectedColumns);

        // If no columns selected or all columns selected, return original data
        if (selectedColumns.size === 0 || selectedColumns.size >= data.columns.length) {
            return data;
        }

        // Filter columns and rows based on selection
        const columnIndices = selectedColumnsArray
            .map(col => data.columns.indexOf(col))
            .filter(idx => idx !== -1);

        const filteredColumns = selectedColumnsArray;
        const filteredRows = data.rows.map(row =>
            columnIndices.map(idx => row[idx])
        );

        return {
            columns: filteredColumns,
            rows: filteredRows
        };
    }, [selectedColumns]);

    return {
        // State
        selectedColumns,
        isColumnSelectorOpen,

        // Setters
        setSelectedColumns: setSelectedColumnsDirectly,
        setIsColumnSelectorOpen,

        // Basic operations
        toggleColumnSelection,
        selectAllColumns,
        deselectAllColumns,

        // Selector visibility
        toggleColumnSelector,
        openColumnSelector,
        closeColumnSelector,

        // Save operation
        handleSaveColumns,

        // Utility functions
        getSelectedColumnsArray,
        isColumnSelected,
        areAllColumnsSelected,
        areNoColumnsSelected,
        applyColumnSelectionToData,
    };
};

