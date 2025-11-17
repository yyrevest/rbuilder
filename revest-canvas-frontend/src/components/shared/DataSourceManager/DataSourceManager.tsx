"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FiChevronLeft, FiGrid, FiSave, FiSearch } from "react-icons/fi";
import { IoAlertCircle } from "react-icons/io5";
import { getToolbarStyle } from "../../../config/toolbarStyles";
import { useScrollbarStyles } from "../../../utils/scrollbarStyles";
import { ComboBox } from "../ComboBox";
import { StyledPopup } from "../StyledPopup";
import { ActionButtons } from "./components/ActionButtons";
import { ColumnSelector } from "./components/ColumnSelector";
import { DataTable } from "./components/DataTable";
import { FilterRule } from "./components/FilterRule";
import { RowLimit } from "./components/RowLimit";
import { SummarizationStage } from "./components/SummarizationStage";
import { useColumnSelection } from "./hooks/useColumnSelection";
import { useFiltering } from "./hooks/useFiltering";
import { useMetabase } from "./hooks/useMetabase";
import { useSummarization } from "./hooks/useSummarization";
import { ColumnData, SummarizationStage as SummarizationStageType, TablePopupProps, TablePopupTab } from "./types";
import { filterDisplayColumns, getColumnOptions, getDisplayColumnIndices, isNumericColumn } from "./utils/columnUtils";
import { buildNestedQuery as buildNestedQueryUtil, separateFilters as separateFiltersUtil } from "./utils/metabaseQueryBuilder";
import { addRLSToPreAggFilters, hasSupportedRLSColumn } from "./utils/rlsFilters";

export const TablePopup: React.FC<TablePopupProps> = ({ isOpen, onClose, toolbarStyle, onDataFiltered, validateData, validateStages, title = "Table Settings", tabs, defaultTab, hasTabs = false }) => {
    const [fullColumnData, setFullColumnData] = useState<ColumnData | null>(null);
    const [rowLimit, setRowLimit] = useState<number | null>(null);
    const [isRowLimitExpanded, setIsRowLimitExpanded] = useState(true);
    const [showRLSErrorPopup, setShowRLSErrorPopup] = useState(false);

    // Metabase hook
    const metabase = useMetabase(isOpen, async (model, data, metadata) => {
        // Callback when model is selected - initialize column selection and original data
        // Data is already filtered with RLS filters at this point (filtered in useMetabase hook)
        // Check if model has at least one of the supported RLS columns (using metadata columns)
        const metadataColumns = metadata?.result_metadata?.map((col: any) => col['display-name'] || col.display_name) || [];
        const hasSupportedRLS = hasSupportedRLSColumn(metadataColumns);
        
        if (!hasSupportedRLS) {
            // Clear model data and state immediately since model cannot be viewed
            setModelData(null);
            setSelectedModel(null);
            setModelMetadata(null);
            // Clear local state
            setFullColumnData(null);
            setOriginalColumnData(null);
            setSelectedColumns(new Set());
            // Show error popup if no supported RLS columns found
            setShowRLSErrorPopup(true);
            return; // Don't proceed with initialization
        }
        
        // Data is already filtered with RLS filters, just use it directly
        setFullColumnData(data);
        setOriginalColumnData(data);
        
        // Initialize selected columns to all columns from metadata
        setSelectedColumns(new Set(metadataColumns));
    }, async (data, metadata) => {
        // Callback when data is loaded
        setFullColumnData(data);
    });

    const {
        metabaseModels,
        selectedModel,
        modelData,
        setModelData,
        setSelectedModel,
        setModelMetadata,
        modelMetadata,
        isLoading,
        isLoadingModels,
        setIsLoading,
        selectModel,
        fetchModelData,
        fetchRawQuery,
        getColumnFieldRef
    } = metabase;

    // Summarization hook
    const summarization = useSummarization(getColumnFieldRef, async (stages: SummarizationStageType[]) => {
        // Callback when stages change - can be used for cleanup or data restoration
        // This will be called from removeSummarizationStage
    });

    const {
        summarizationStages,
        isSummarizeFunctionDropdownOpen,
        selectedFunctionForColumn,
        isSummarizeColumnSelectorOpen,
        setIsSummarizeFunctionDropdownOpen,
        setSelectedFunctionForColumn,
        setIsSummarizeColumnSelectorOpen,
        addSummarizationStage,
        removeSummarizationStage,
        updateSummarizationStage,
        toggleSummarizationStage,
        buildAggregationsFromFunctions,
        buildGroupBy,
        buildColumnsFromStage,
        buildNestedQueryForStages: buildNestedQueryForStagesFromHook,
        getAggregationFieldRef,
        functionRequiresColumn
    } = summarization;

    // Filtering hook
    const filtering = useFiltering(
        getColumnFieldRef,
        getAggregationFieldRef,
        modelMetadata
    );

    const {
        rules,
        openRuleColumnSelector,
        setOpenRuleColumnSelector,
        addRule,
        removeRule,
        updateRule,
        toggleRule,
        buildFiltersFromRules,
        isRelativeDateOption,
        requiresValue,
        requiresBooleanValue,
        requiresTextValue,
        requiresDateValue,
        requiresTwoValues
    } = filtering;

    const [originalColumnData, setOriginalColumnData] = useState<ColumnData | null>(null);
    const [stageColumnData, setStageColumnData] = useState<Map<string, ColumnData>>(new Map()); // Store data for each stage

    // Column selection save handler with proper dependencies
    const handleSaveColumnsCallback = useCallback(async (selectedColumnsArray: string[]) => {
        if (!selectedModel || !fullColumnData) return;

        setIsLoading(true);
        try {
            // Add RLS filters even when fetching without user filters
            const rlsFilters = addRLSToPreAggFilters(
                [],
                fullColumnData.columns,
                getColumnFieldRef
            );
            
            const result = await fetchModelData(selectedModel, {
                filters: rlsFilters.length > 0 ? rlsFilters : undefined
            });
            const dataRows = result.rows || [];

            // Apply column selection
            if (selectedColumnsArray.length > 0 && selectedColumnsArray.length < fullColumnData.columns.length) {
                const columnIndices = selectedColumnsArray.map(col => fullColumnData.columns.indexOf(col)).filter(idx => idx !== -1);
                const filteredColumns = selectedColumnsArray;
                const filteredRows = dataRows.map((row: any[]) =>
                    columnIndices.map(idx => row[idx])
                );
                setModelData({ columns: filteredColumns, rows: filteredRows });
            } else {
                // Show all columns if none are selected or all are selected
                setModelData({
                    columns: fullColumnData.columns,
                    rows: dataRows
                });
            }
        } catch (error) {
            console.error("Error applying column selection:", error);
        } finally {
            setIsLoading(false);
        }
    }, [selectedModel, fullColumnData, fetchModelData]);

    // Column selection hook
    const columnSelection = useColumnSelection(undefined, handleSaveColumnsCallback);
    const {
        selectedColumns,
        setSelectedColumns,
        isColumnSelectorOpen,
        setIsColumnSelectorOpen,
        toggleColumnSelection,
        selectAllColumns,
        deselectAllColumns,
        toggleColumnSelector,
        handleSaveColumns
    } = columnSelection;

    useScrollbarStyles();

    useEffect(() => {
        const style = document.createElement('style');
        style.textContent = `
            @keyframes spin {
                to { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);
        return () => {
            document.head.removeChild(style);
        };
    }, []);



    // Handle model selection with column initialization
    const handleModelSelect = useCallback(async (modelId: string) => {
        await selectModel(modelId);
    }, [selectModel]);



    // Wrapper for removeSummarizationStage that handles data restoration
    const removeSummarizationStageWithRestore = async (stageId: string) => {
        if (!selectedModel || !originalColumnData) return;

        try {
            setIsLoading(true);
            // Remove the stage first
            await removeSummarizationStage(stageId);

            // Restore data for remaining stages
            const remainingStages = summarizationStages.filter(s => s.id !== stageId);
            if (remainingStages.length === 0) {
                // No stages left - restore original data
                setFullColumnData(originalColumnData);
                setModelData(originalColumnData);
                setSelectedColumns(new Set(originalColumnData.columns));
            } else {
                // Restore data for remaining stages
                await restoreStageData(remainingStages);
            }
        } catch (error) {
            console.error("Error removing summarization stage:", error);
            setFullColumnData(originalColumnData);
            setModelData(originalColumnData);
            setSelectedColumns(new Set(originalColumnData.columns));
        } finally {
            setIsLoading(false);
        }
    };

    const restoreStageData = async (stages: SummarizationStageType[]) => {
        if (!selectedModel || !originalColumnData) return;

        try {
            setIsLoading(true);

            const filters = buildFiltersFromRules(stages);
            const { preAgg: preAggFilters, postAgg: postAggFilters } = separateFiltersUtil(filters || []);
            
            // Add RLS filters to pre-aggregation filters
            const preAggWithRLS = addRLSToPreAggFilters(
                preAggFilters,
                originalColumnData.columns,
                getColumnFieldRef
            );

            if (stages.length === 1) {
                // Single stage - use regular API
                const stage = stages[0];
                const aggregations = buildAggregationsFromFunctions(stage);
                const groupBy = buildGroupBy(stage);
                const limitToUse = rowLimit !== null ? rowLimit : undefined;

                const result = await fetchModelData(selectedModel, {
                    filters: preAggWithRLS.length > 0 ? preAggWithRLS : undefined,
                    limit: limitToUse,
                    aggregation: aggregations || undefined,
                    groupBy: groupBy || undefined
                });

                let dataRows = result.rows || [];
                const dataColumns = result.columns || [];

                // Apply post-aggregation filters client-side if needed
                if (postAggFilters.length > 0 && dataRows.length > 0) {
                    dataRows = applyClientSideFilters(dataRows, dataColumns, postAggFilters, stages);
                }

                // Build column names
                const columns = dataColumns.length > 0 ? dataColumns : buildColumnsFromStage(stage);

                setModelData({ columns, rows: dataRows });
                setFullColumnData({ columns, rows: dataRows });
                setSelectedColumns(new Set(columns));
            } else if (stages.length > 1) {
                // Multiple stages - use nested query
                // Build nested query with remaining stages
                const nestedQuery = buildNestedQueryForStages(stages);

                if (nestedQuery) {
                    const result = await fetchRawQuery(nestedQuery);
                    let dataRows = result.rows || [];
                    const dataColumns = result.columns || [];

                    // Apply post-aggregation filters client-side if needed
                    if (postAggFilters.length > 0 && dataRows.length > 0) {
                        dataRows = applyClientSideFilters(dataRows, dataColumns, postAggFilters, stages);
                    }

                    // Build column names from the last stage
                    const lastStage = stages[stages.length - 1];
                    const columns = dataColumns.length > 0 ? dataColumns : buildColumnsFromStage(lastStage);

                    setModelData({ columns, rows: dataRows });
                    setFullColumnData({ columns, rows: dataRows });
                    setSelectedColumns(new Set(columns));
                }
            }
        } catch (error) {
            console.error("Error restoring stage data:", error);
        } finally {
            setIsLoading(false);
        }
    };


    // Wrapper for buildNestedQueryForStages that uses hook version
    const buildNestedQueryForStages = (stages: SummarizationStageType[]): any => {
        if (!selectedModel || !fullColumnData) return null;

        const filters = buildFiltersFromRules(stages);
        const { preAgg, postAgg } = separateFiltersUtil(filters || []);
        
        // Add RLS filters to pre-aggregation filters
        const preAggWithRLS = addRLSToPreAggFilters(
            preAgg,
            fullColumnData.columns,
            getColumnFieldRef
        );

        // Get the model's query from metadata if available
        const modelQuery = modelMetadata?.dataset_query?.query;

        return buildNestedQueryForStagesFromHook(stages, {
            sourceTable: `card__${selectedModel.id}`,
            databaseId: selectedModel.database_id,
            filters,
            preAggFilters: preAggWithRLS,
            postAggFilters: postAgg,
            rowLimit: rowLimit ?? undefined
        }, modelQuery);
    };



    const applyClientSideFilters = (
        rows: any[][],
        columns: string[],
        filters: any[],
        stages: SummarizationStageType[]
    ): any[][] => {
        if (!filters || filters.length === 0) return rows;

        return rows.filter(row => {
            return filters.every(filter => {
                return evaluateFilter(filter, row, columns, stages);
            });
        });
    };

    const evaluateFilter = (
        filter: any[],
        row: any[],
        columns: string[],
        stages: SummarizationStageType[]
    ): boolean => {
        if (!Array.isArray(filter) || filter.length === 0) return true;

        const operator = filter[0];
        const fieldRef = filter[1];

        // Get the column index for the field reference
        let columnIndex = -1;
        let value: any;

        // Check if fieldRef is an aggregation expression
        if (Array.isArray(fieldRef) && fieldRef.length > 0 && typeof fieldRef[0] === 'string') {
            const aggType = fieldRef[0];
            // Find which aggregation this corresponds to by checking all stages
            for (const stage of stages) {
                for (let i = 0; i < stage.functions.length; i++) {
                    const funcObj = stage.functions[i];
                    let expectedColumnName: string;

                    if (funcObj.function === 'Count of rows' || funcObj.function === 'Cumulative count of rows') {
                        expectedColumnName = 'Count';
                    } else if (funcObj.column) {
                        const funcName = funcObj.function.replace(' of ...', '');
                        expectedColumnName = `${funcName} of ${funcObj.column}`;
                    } else {
                        continue;
                    }

                    // Find this column in the result columns
                    columnIndex = columns.indexOf(expectedColumnName);
                    if (columnIndex !== -1) break;
                }
                if (columnIndex !== -1) break;
            }
        }

        if (columnIndex === -1 || columnIndex >= row.length) return true;
        value = row[columnIndex];

        const filterValue = filter[2];
        const filterValue2 = filter[3];

        switch (operator) {
            case '=':
                return value == filterValue;
            case '!=':
                return value != filterValue;
            case '>':
                return Number(value) > Number(filterValue);
            case '<':
                return Number(value) < Number(filterValue);
            case '>=':
                return Number(value) >= Number(filterValue);
            case '<=':
                return Number(value) <= Number(filterValue);
            case 'between':
                return Number(value) >= Number(filterValue) && Number(value) <= Number(filterValue2);
            case 'and':
                // Recursively evaluate all sub-filters
                return filter.slice(1).every((subFilter: any) =>
                    evaluateFilter(subFilter, row, columns, stages)
                );
            case 'is-null':
                return value === null || value === undefined;
            case 'not-null':
                return value !== null && value !== undefined;
            default:
                return true;
        }
    };



    const buildNestedQuery = (): any => {
        if (!selectedModel || !fullColumnData) return null;

        const filters = buildFiltersFromRules();
        const { preAgg, postAgg } = separateFiltersUtil(filters || []);

        // Add RLS filters to pre-aggregation filters
        const preAggWithRLS = addRLSToPreAggFilters(
            preAgg,
            fullColumnData.columns,
            getColumnFieldRef
        );

        // Get the model's query from metadata if available
        const modelQuery = modelMetadata?.dataset_query?.query;

        return buildNestedQueryUtil(
            summarizationStages,
            {
                sourceTable: `card__${selectedModel.id}`,
                databaseId: selectedModel.database_id,
                filters: filters || [],
                preAggFilters: preAggWithRLS,
                postAggFilters: postAgg,
                rowLimit: rowLimit
            },
            buildAggregationsFromFunctions,
            buildGroupBy,
            modelQuery
        );
    };

    const applyFiltersAndRefresh = async () => {
        if (!selectedModel || !fullColumnData) return;

        setIsLoading(true);
        try {
            const filters = buildFiltersFromRules();

            // Check if we have multiple stages - if so, use nested query
            if (summarizationStages.length > 1 || (summarizationStages.length === 1 && summarizationStages[0].functions.length > 0)) {
                // Build nested query
                const nestedQuery = buildNestedQuery();

                // Check if aggregations reference other aggregations (e.g., ["aggregation", 0])
                // This means we need to use raw query with source-query instead of the simple API
                const hasAggregationReferences = (aggregations: any[] | null): boolean => {
                    if (!aggregations) return false;
                    const checkForAggregation = (item: any): boolean => {
                        if (Array.isArray(item)) {
                            if (item.length >= 2 && item[0] === 'aggregation') return true;
                            return item.some((subItem: any) => checkForAggregation(subItem));
                        }
                        return false;
                    };
                    return aggregations.some((agg: any) => checkForAggregation(agg));
                };

                // For now, we'll need to update the API to handle this
                // But let's first try with a single-stage approach for backwards compatibility
                if (summarizationStages.length === 1) {
                    const stage = summarizationStages[0];
                    const aggregations = buildAggregationsFromFunctions(stage);
                    const groupBy = buildGroupBy(stage);

                    // If aggregations reference other aggregations, we must use raw query with source-query
                    if (hasAggregationReferences(aggregations)) {
                        try {
                            const nestedQuery = buildNestedQuery();
                            if (nestedQuery) {
                                const result = await fetchRawQuery(nestedQuery);
                                let dataRows = result.rows || [];
                                const dataColumns = result.columns || [];

                                // Apply post-aggregation filters client-side if needed
                                const { postAgg: postAggFilters } = separateFiltersUtil(filters || []);
                                const hasPostAggregationFilter = postAggFilters.length > 0;
                                if (hasPostAggregationFilter && dataRows.length > 0) {
                                    dataRows = applyClientSideFilters(dataRows, dataColumns, postAggFilters, summarizationStages);
                                }

                                // Update model data (keep all columns including RLS_ in state)
                                if (dataRows.length > 0 || dataColumns.length > 0) {
                                    const newColumnData: ColumnData = {
                                        columns: dataColumns,
                                        rows: dataRows
                                    };
                                    setModelData(newColumnData);
                                    setFullColumnData(newColumnData);
                                    
                                    // Filter RLS_ columns when calling onDataFiltered
                                    const displayColumns = filterDisplayColumns(dataColumns);
                                    const displayIndices = getDisplayColumnIndices(dataColumns);
                                    // Get the group by column from the last summarization stage
                                    const lastStage = summarizationStages.length > 0 ? summarizationStages[summarizationStages.length - 1] : null;
                                    const groupByColumn = lastStage?.groupByColumn || null;
                                    
                                    onDataFiltered({
                                        columns: displayColumns,
                                        rows: dataRows.map((row: any[]) => {
                                            const rowObj: Record<string, any> = {};
                                            displayColumns.forEach((col, displayIdx) => {
                                                const originalIdx = displayIndices[displayIdx];
                                                rowObj[col] = row[originalIdx];
                                            });
                                            return rowObj;
                                        }),
                                        groupByColumn: groupByColumn
                                    });
                                }
                            }
                        } catch (error: any) {
                            console.error("❌ [applyFiltersAndRefresh] Error fetching raw query with aggregation references:", error);
                            console.error("❌ [applyFiltersAndRefresh] Error details:", error.response?.data || error.message);
                            console.error("❌ [applyFiltersAndRefresh] Error stack:", error.stack);
                        } finally {
                            setIsLoading(false);
                        }
                        return;
                    }

                    // Separate pre-aggregation filters (on regular columns) from post-aggregation filters (on aggregated columns)
                    const { preAgg: preAggFilters, postAgg: postAggFilters } = separateFiltersUtil(filters || []);
                    
                    // Add RLS filters to pre-aggregation filters
                    const preAggWithRLS = addRLSToPreAggFilters(
                        preAggFilters,
                        fullColumnData.columns,
                        getColumnFieldRef
                    );
                    
                    const hasPostAggregationFilter = postAggFilters.length > 0;

                    // Use rowLimit if set, otherwise use default or aggregation-specific behavior
                    const limitToUse = hasPostAggregationFilter ? undefined : (rowLimit !== null ? rowLimit : undefined);

                    // Fetch data with pre-aggregation filters (including RLS) only (if any)
                    const result = await fetchModelData(selectedModel, {
                        filters: preAggWithRLS.length > 0 ? preAggWithRLS : undefined,
                        limit: limitToUse,
                        aggregation: aggregations || undefined,
                        groupBy: groupBy || undefined
                    });

                    let dataRows = result.rows || [];
                    const dataColumns = result.columns || [];

                    // Apply post-aggregation filters client-side if needed
                    if (hasPostAggregationFilter && dataRows.length > 0) {
                        dataRows = applyClientSideFilters(dataRows, dataColumns, postAggFilters, summarizationStages);
                    }

                    // Handle aggregated results (like count)
                    if (aggregations && aggregations.length > 0) {
                        // For count-only queries, format the result properly
                        if (stage.functions.length === 1 && stage.functions[0].function === 'Count of rows' && !groupBy) {
                            // Count without group by returns a single number
                            const count = dataRows.length > 0 ? (dataRows[0]?.[0] || dataRows[0] || 0) : 0;
                            setModelData({
                                columns: ['Count'],
                                rows: [[count]]
                            });
                        } else {
                            // For other aggregations or with group by, use the data as-is
                            if (groupBy && dataRows.length > 0) {
                                // Use columns from API if available, otherwise build them
                                const columns = dataColumns.length > 0
                                    ? dataColumns
                                    : (() => {
                                        const cols: string[] = [];
                                        if (groupBy.length > 0) {
                                            cols.push(stage.groupByColumn || 'Group');
                                        }
                                        stage.functions.forEach((funcObj: { function: string; column: string | null }) => {
                                            const func = funcObj.function;
                                            if (func === 'Count of rows') {
                                                cols.push('Count');
                                            } else if (funcObj.column) {
                                                const funcName = func.replace(' of ...', '');
                                                cols.push(`${funcName} of ${funcObj.column}`);
                                            } else {
                                                cols.push(func.replace(' of ...', ''));
                                            }
                                        });
                                        return cols;
                                    })();
                                setModelData({
                                    columns,
                                    rows: dataRows
                                });
                                // Update fullColumnData to reflect the new aggregated columns
                                // This allows subsequent filters/operations to use the aggregated columns
                                setFullColumnData({
                                    columns,
                                    rows: dataRows
                                });
                                // Reset selected columns to all new columns
                                setSelectedColumns(new Set(columns));
                            } else {
                                // No group by - single row result
                                const columns = dataColumns.length > 0
                                    ? dataColumns
                                    : stage.functions.map((funcObj: { function: string; column: string | null }) => {
                                        const func = funcObj.function;
                                        if (func === 'Count of rows') return 'Count';
                                        if (funcObj.column) {
                                            const funcName = func.replace(' of ...', '');
                                            return `${funcName} of ${funcObj.column}`;
                                        }
                                        return func.replace(' of ...', '');
                                    });
                                setModelData({
                                    columns,
                                    rows: dataRows.length > 0 ? dataRows : []
                                });
                            }
                        }
                    } else {
                        // Regular query without aggregation
                        if (selectedColumns.size > 0 && selectedColumns.size < fullColumnData.columns.length) {
                            const selectedColumnsArray = Array.from(selectedColumns);
                            const columnIndices = selectedColumnsArray.map(col => fullColumnData.columns.indexOf(col)).filter(idx => idx !== -1);
                            const filteredColumns = selectedColumnsArray;
                            const filteredRows = dataRows.map(row =>
                                columnIndices.map(idx => row[idx])
                            );
                            setModelData({ columns: filteredColumns, rows: filteredRows });
                        } else {
                            setModelData({
                                columns: fullColumnData.columns,
                                rows: dataRows
                            });
                        }
                    }
                } else {
                    // Multiple stages - use nested query
                    const nestedQuery = buildNestedQuery();
                    if (nestedQuery) {

                        const result = await fetchRawQuery(nestedQuery);
                        let dataRows = result.rows || [];
                        const dataColumns = result.columns || [];

                        // Apply post-aggregation filters client-side if needed
                        const { postAgg: postAggFiltersForClient } = separateFiltersUtil(filters || []);
                        const hasPostAggregationFilter = postAggFiltersForClient.length > 0;

                        if (hasPostAggregationFilter && dataRows.length > 0) {
                            dataRows = applyClientSideFilters(dataRows, dataColumns, postAggFiltersForClient, summarizationStages);
                        }

                        // Build column names from the last stage
                        const lastStage = summarizationStages[summarizationStages.length - 1];
                        const columns = dataColumns.length > 0
                            ? dataColumns
                            : (() => {
                                const cols: string[] = [];
                                if (lastStage.groupByColumn) {
                                    cols.push(lastStage.groupByColumn);
                                }
                                lastStage.functions.forEach((funcObj: { function: string; column: string | null }) => {
                                    const func = funcObj.function;
                                    if (func === 'Count of rows') {
                                        cols.push('Count');
                                    } else if (funcObj.column) {
                                        const funcName = func.replace(' of ...', '');
                                        cols.push(`${funcName} of ${funcObj.column}`);
                                    } else {
                                        cols.push(func.replace(' of ...', ''));
                                    }
                                });
                                return cols;
                            })();

                        setModelData({
                            columns,
                            rows: dataRows
                        });

                        // Update fullColumnData for subsequent operations
                        setFullColumnData({
                            columns,
                            rows: dataRows
                        });
                        setSelectedColumns(new Set(columns));
                    }
                }
            } else {
                // No summarization stages - regular query with filters and column selection
                const preAggFilters = filters || [];
                
                // Add RLS filters
                const preAggWithRLS = addRLSToPreAggFilters(
                    preAggFilters,
                    fullColumnData.columns,
                    getColumnFieldRef
                );
                
                const limitToUse = rowLimit !== null ? rowLimit : undefined;

                const result = await fetchModelData(selectedModel, {
                    filters: preAggWithRLS.length > 0 ? preAggWithRLS : undefined,
                    limit: limitToUse
                });

                let dataRows = result.rows || [];
                const dataColumns = result.columns || [];

                // Apply column selection if needed
                if (selectedColumns.size > 0 && selectedColumns.size < fullColumnData.columns.length) {
                    const selectedColumnsArray = Array.from(selectedColumns);
                    const columnIndices = selectedColumnsArray.map(col => fullColumnData.columns.indexOf(col)).filter(idx => idx !== -1);
                    const filteredColumns = selectedColumnsArray;
                    const filteredRows = dataRows.map(row =>
                        columnIndices.map(idx => row[idx])
                    );
                    setModelData({ columns: filteredColumns, rows: filteredRows });
                } else {
                    setModelData({
                        columns: fullColumnData.columns,
                        rows: dataRows
                    });
                }
            }
        } catch (error) {
            console.error("Error applying filters and refreshing data:", error);
        } finally {
            setIsLoading(false);
        }
    };


    // Build main content - all the existing data source manager content
    // This will be used when tabs are not provided, or as content for a tab
    const renderMainContent = () => (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            overflow: 'hidden',
            padding: 0,
            minHeight: 0,
            position: 'relative'
        }}>
            {/* Scrollable Content Section */}
            <div style={{
                flex: '1 1 auto',
                overflowY: 'auto',
                overflowX: 'hidden',
                minHeight: 0,
                height: '0',
                padding: '1.5rem 1.5rem 1rem 1.5rem',
                WebkitOverflowScrolling: 'touch'
            }} className="revest-scrollbar">
                {/* Model Selector - Inside scrollable area */}
                <p style={{ marginBottom: '1rem' }}>Select a Metabase model to link to this table:</p>
                <ComboBox
                    options={metabaseModels.map(model => ({ label: model.name, value: model.id.toString() }))}
                    onSelect={handleModelSelect}
                    placeholder="Select a model..."
                    value={selectedModel?.id.toString() || null}
                    toolbarStyle={toolbarStyle}
                    isLoading={isLoadingModels}
                />
                <div style={{ marginTop: '1.5rem' }}>
                {isLoading && (
                    <div style={{
                        textAlign: 'center',
                        padding: '2rem',
                        color: 'rgba(255, 255, 255, 0.7)'
                    }}>
                        <div style={{
                            display: 'inline-block',
                            width: '20px',
                            height: '20px',
                            border: '2px solid rgba(255, 255, 255, 0.3)',
                            borderTopColor: 'white',
                            borderRadius: '50%',
                            animation: 'spin 0.6s linear infinite'
                        }} />
                        <p style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>Loading data...</p>
                    </div>
                )}

                {/* Column Selector */}
                {modelData && fullColumnData && fullColumnData.columns.length > 0 && (() => {
                    const displayColumns = filterDisplayColumns(fullColumnData.columns);
                    // Filter selectedColumns to only include visible columns for display purposes
                    const visibleSelectedColumns = new Set(
                        Array.from(selectedColumns).filter(col => displayColumns.includes(col))
                    );
                    return (
                        <ColumnSelector
                            columns={displayColumns}
                            selectedColumns={visibleSelectedColumns}
                            isOpen={isColumnSelectorOpen}
                            onToggle={toggleColumnSelector}
                            onToggleColumn={toggleColumnSelection}
                            onSelectAll={() => selectAllColumns(displayColumns)}
                            onDeselectAll={deselectAllColumns}
                            onSave={handleSaveColumns}
                        />
                    );
                })()}

                {modelData && modelData.rows.length > 0 && (() => {
                    const displayColumns = filterDisplayColumns(modelData.columns);
                    const displayIndices = getDisplayColumnIndices(modelData.columns);
                    const displayRows = modelData.rows.map(row => 
                        displayIndices.map(idx => row[idx])
                    );
                    return (
                        <DataTable
                            columns={displayColumns}
                            rows={displayRows}
                            maxRows={10}
                        />
                    );
                })()}
                {modelData && modelData.rows.length === 0 && (
                    <div style={{
                        textAlign: 'center',
                        padding: '2rem',
                        color: 'rgba(255, 255, 255, 0.6)',
                        fontSize: '0.9rem'
                    }}>
                        No data available for this model.
                    </div>
                )}

                {/* Initial Action Buttons Section - Only show when no rules exist and no row limit and no summarize (unless groupBy is applied) */}
                {modelData && modelData.rows.length > 0 && rules.length === 0 && rowLimit === null && summarizationStages.length === 0 && (
                    <ActionButtons
                        showFilter={true}
                        showSummarize={true}
                        showJoinData={true}
                        showCustomColumn={true}
                        showSort={true}
                        showRowLimit={true}
                        onFilter={addRule}
                        onSummarize={addSummarizationStage}
                        onRowLimit={() => {
                            setRowLimit(10);
                            setIsRowLimitExpanded(true);
                        }}
                    />
                )}

                {/* Apply Filters Button */}
                {(() => {
                    // Show button if:
                    // 1. There are complete filter rules, OR
                    // 2. "Count of rows" is selected in summarize (only implemented function), OR
                    // 3. Row limit is set
                    const hasCompleteRule = rules.length > 0 && rules.some(rule => {
                        if (!rule.selectedColumn || !rule.selectedOption) return false;
                        const option = rule.selectedOption;
                        const needsValue = requiresValue(option);
                        const needsTwoValues = requiresTwoValues(option);
                        // If no value needed (Empty/Not empty or relative dates), rule is complete
                        if (!needsValue) return true;
                        // If two values needed (Between), check both
                        if (needsTwoValues) return rule.filterValue && rule.filterValue2;
                        // Otherwise check single value
                        return !!rule.filterValue;
                    });
                    // Show button for functions that are complete (have required columns if needed)
                    const hasCompleteSummarize = summarizationStages.length > 0 && summarizationStages.some(stage =>
                        stage.functions.length > 0 && stage.functions.every((funcObj: { function: string; column: string | null }) => {
                            const func = funcObj.function;
                            if (func === 'Count of rows' || func === 'Cumulative count of rows') {
                                return true; // No column needed
                            }
                            return funcObj.column !== null; // Column-based functions need a column
                        })
                    );
                    const hasRowLimit = rowLimit !== null;

                    return hasCompleteRule || hasCompleteSummarize || hasRowLimit;
                })() && (
                        <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
                            <button
                                onClick={applyFiltersAndRefresh}
                                disabled={isLoading}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    padding: '8px 16px',
                                    background: isLoading
                                        ? 'rgba(255, 255, 255, 0.1)'
                                        : 'rgba(59, 130, 246, 0.3)',
                                    border: `1px solid ${isLoading
                                        ? 'rgba(255, 255, 255, 0.2)'
                                        : 'rgba(59, 130, 246, 0.5)'}`,
                                    borderRadius: '6px',
                                    color: 'rgba(255, 255, 255, 0.9)',
                                    cursor: isLoading ? 'not-allowed' : 'pointer',
                                    fontSize: '0.875rem',
                                    fontWeight: 500,
                                    transition: 'all 0.2s ease'
                                }}
                                onMouseEnter={(e) => {
                                    if (!isLoading) {
                                        e.currentTarget.style.background = 'rgba(59, 130, 246, 0.4)';
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = isLoading
                                        ? 'rgba(255, 255, 255, 0.1)'
                                        : 'rgba(59, 130, 246, 0.3)';
                                }}
                            >
                                {isLoading ? 'Applying...' : 'Apply Filters'}
                            </button>
                        </div>
                    )}

                {/* Rules Display - Only show before summarize if no groupBy is applied */}
                {rules.length > 0 && !summarizationStages.some(s => s.groupByColumn !== null) && (
                    <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {rules.map((rule) => (
                            <FilterRule
                                key={rule.id}
                                rule={rule}
                                modelMetadata={modelMetadata}
                                fullColumnData={fullColumnData}
                                openRuleColumnSelector={openRuleColumnSelector}
                                toolbarStyle={toolbarStyle}
                                onToggle={toggleRule}
                                onRemove={removeRule}
                                onUpdate={updateRule}
                                onOpenColumnSelector={(ruleId) => setOpenRuleColumnSelector(openRuleColumnSelector === ruleId ? null : ruleId)}
                                onOpenOperatorSelector={(ruleId) => setOpenRuleColumnSelector(openRuleColumnSelector === `${ruleId}-operator` ? null : `${ruleId}-operator`)}
                                onOpenBooleanValueSelector={(ruleId) => setOpenRuleColumnSelector(openRuleColumnSelector === `${ruleId}-bool-value` ? null : `${ruleId}-bool-value`)}
                            />
                        ))}
                    </div>
                )}

                {/* Rules Display - Show after summarize box when groupBy is applied */}
                {rules.length > 0 && summarizationStages.some(s => s.groupByColumn !== null) && (
                    <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {rules.map((rule) => (
                            <FilterRule
                                key={rule.id}
                                rule={rule}
                                modelMetadata={modelMetadata}
                                fullColumnData={fullColumnData}
                                openRuleColumnSelector={openRuleColumnSelector}
                                toolbarStyle={toolbarStyle}
                                onToggle={toggleRule}
                                onRemove={removeRule}
                                onUpdate={updateRule}
                                onOpenColumnSelector={(ruleId) => setOpenRuleColumnSelector(openRuleColumnSelector === ruleId ? null : ruleId)}
                                onOpenOperatorSelector={(ruleId) => setOpenRuleColumnSelector(openRuleColumnSelector === `${ruleId}-operator` ? null : `${ruleId}-operator`)}
                                onOpenBooleanValueSelector={(ruleId) => setOpenRuleColumnSelector(openRuleColumnSelector === `${ruleId}-bool-value` ? null : `${ruleId}-bool-value`)}
                            />
                        ))}
                    </div>
                )}

                {/* Action Buttons Section - Show only Summarize, Sort, Row limit after rules are created (unless groupBy is applied or rowLimit is set) */}
                {modelData && modelData.rows.length > 0 && rules.length > 0 && rowLimit === null && summarizationStages.length === 0 && (
                    <ActionButtons
                        showSummarize={true}
                        showSort={true}
                        showRowLimit={true}
                        onFilter={addRule}
                        onSummarize={addSummarizationStage}
                        onRowLimit={() => {
                            setRowLimit(10);
                            setIsRowLimitExpanded(true);
                        }}
                    />
                )}

                {/* Summarize Boxes - Render all stages */}
                {summarizationStages.map((stage, stageIndex) => (
                    <SummarizationStage
                        key={stage.id}
                        stage={stage}
                        stageIndex={stageIndex}
                        totalStages={summarizationStages.length}
                        fullColumnData={fullColumnData}
                        isFunctionDropdownOpen={isSummarizeFunctionDropdownOpen === stage.id}
                        toolbarStyle={toolbarStyle}
                        openRuleColumnSelector={openRuleColumnSelector}
                        onToggle={toggleSummarizationStage}
                        onRemove={removeSummarizationStageWithRestore}
                        onUpdate={updateSummarizationStage}
                        onOpenFunctionDropdown={(stageId) => setIsSummarizeFunctionDropdownOpen(stageId)}
                        onCloseFunctionDropdown={() => setIsSummarizeFunctionDropdownOpen(null)}
                        onOpenGroupBySelector={(stageId) => {
                            if (!fullColumnData) return;
                            setOpenRuleColumnSelector(`summarize-groupby-${stageId}`);
                        }}
                        onSelectFunctionForColumn={(stageId, func) => {
                            setSelectedFunctionForColumn({ stageId, function: func });
                        }}
                        onOpenColumnSelector={() => setIsSummarizeColumnSelectorOpen(true)}
                    />
                ))}

                {/* Rules Display - Show after summarize box when groupBy is applied (duplicate section) */}
                {rules.length > 0 && summarizationStages.some(s => s.groupByColumn !== null) && (
                    <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {rules.map((rule) => (
                            <FilterRule
                                key={rule.id}
                                rule={rule}
                                modelMetadata={modelMetadata}
                                fullColumnData={fullColumnData}
                                openRuleColumnSelector={openRuleColumnSelector}
                                toolbarStyle={toolbarStyle}
                                onToggle={toggleRule}
                                onRemove={removeRule}
                                onUpdate={updateRule}
                                onOpenColumnSelector={(ruleId) => setOpenRuleColumnSelector(openRuleColumnSelector === ruleId ? null : ruleId)}
                                onOpenOperatorSelector={(ruleId) => setOpenRuleColumnSelector(openRuleColumnSelector === `${ruleId}-operator` ? null : `${ruleId}-operator`)}
                                onOpenBooleanValueSelector={(ruleId) => setOpenRuleColumnSelector(openRuleColumnSelector === `${ruleId}-bool-value` ? null : `${ruleId}-bool-value`)}
                            />
                        ))}
                    </div>
                )}

                {/* Row Limit Box - Show after Summarize boxes */}
                <RowLimit
                    rowLimit={rowLimit}
                    setRowLimit={setRowLimit}
                    isRowLimitExpanded={isRowLimitExpanded}
                    setIsRowLimitExpanded={setIsRowLimitExpanded}
                    toolbarStyle={toolbarStyle}
                />

                {/* Action Buttons Section - Show only after groupBy column is selected, but NOT if rowLimit is set */}
                {modelData && modelData.rows.length > 0 && summarizationStages.some(s => s.groupByColumn !== null) && rowLimit === null && (
                    <ActionButtons
                        showFilter={true}
                        showSummarize={true}
                        showSort={true}
                        showRowLimit={true}
                        onFilter={addRule}
                        onSummarize={addSummarizationStage}
                        onRowLimit={() => {
                            setRowLimit(10);
                            setIsRowLimitExpanded(true);
                        }}
                    />
                )}

                {/* Column Selector for Summarize Functions (rendered outside summarize box) */}
                {isSummarizeColumnSelectorOpen && selectedFunctionForColumn && fullColumnData && (
                    <>
                        {/* Backdrop */}
                        <div
                            onClick={() => {
                                setIsSummarizeColumnSelectorOpen(false);
                                setSelectedFunctionForColumn(null);
                            }}
                            style={{
                                position: 'fixed',
                                top: 0,
                                left: 0,
                                right: 0,
                                bottom: 0,
                                backgroundColor: 'rgba(0, 0, 0, 0.3)',
                                zIndex: 9999,
                                backdropFilter: 'blur(2px)'
                            }}
                        />
                        {/* Modal */}
                        <div
                            onClick={(e) => e.stopPropagation()}
                            style={{
                                position: 'fixed',
                                top: '50%',
                                left: '50%',
                                transform: 'translate(-50%, -50%)',
                                zIndex: 10000,
                                width: '500px',
                                maxWidth: '90%',
                                background: getToolbarStyle(toolbarStyle).background,
                                border: `1px solid ${getToolbarStyle(toolbarStyle).borderColor}`,
                                borderRadius: '8px',
                                boxShadow: getToolbarStyle(toolbarStyle).shadow,
                                padding: '16px',
                                color: getToolbarStyle(toolbarStyle).textColor,
                                maxHeight: '600px',
                                display: 'flex',
                                flexDirection: 'column'
                            }}
                        >
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                marginBottom: '12px'
                            }}>
                                <button
                                    onClick={() => {
                                        setIsSummarizeColumnSelectorOpen(false);
                                        if (selectedFunctionForColumn) {
                                            setIsSummarizeFunctionDropdownOpen(selectedFunctionForColumn.stageId);
                                            setSelectedFunctionForColumn(null);
                                        }
                                    }}
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        color: getToolbarStyle(toolbarStyle).textColor,
                                        cursor: 'pointer',
                                        padding: '4px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center'
                                    }}
                                >
                                    <FiChevronLeft size={20} />
                                </button>
                                <h3 style={{
                                    margin: 0,
                                    fontSize: '1rem',
                                    fontWeight: 600,
                                    color: getToolbarStyle(toolbarStyle).textColor,
                                    flex: 1
                                }}>
                                    {selectedFunctionForColumn?.function || 'Select Column'}
                                </h3>
                                <button
                                    onClick={() => {
                                        setIsSummarizeColumnSelectorOpen(false);
                                        setSelectedFunctionForColumn(null);
                                    }}
                                    style={{
                                        background: 'rgba(255,255,255,0.1)',
                                        border: 'none',
                                        borderRadius: '4px',
                                        width: '24px',
                                        height: '24px',
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        cursor: 'pointer',
                                        color: getToolbarStyle(toolbarStyle).textColor,
                                    }}
                                >
                                    ×
                                </button>
                            </div>

                            {/* Search Bar */}
                            <div style={{ marginBottom: '12px', position: 'relative' }}>
                                <FiSearch
                                    size={16}
                                    style={{
                                        position: 'absolute',
                                        left: '12px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: 'rgba(255, 255, 255, 0.5)'
                                    }}
                                />
                                <input
                                    type="text"
                                    placeholder="Find..."
                                    style={{
                                        width: '100%',
                                        padding: '10px 12px 10px 36px',
                                        background: 'rgba(255,255,255,0.1)',
                                        border: `1px solid ${getToolbarStyle(toolbarStyle).borderColor}`,
                                        borderRadius: '6px',
                                        color: getToolbarStyle(toolbarStyle).textColor,
                                        fontSize: '0.875rem',
                                        outline: 'none'
                                    }}
                                    onFocus={(e) => {
                                        e.target.style.borderColor = 'rgba(255, 255, 255, 0.5)';
                                    }}
                                    onBlur={(e) => {
                                        e.target.style.borderColor = getToolbarStyle(toolbarStyle).borderColor || 'rgba(255, 255, 255, 0.2)';
                                    }}
                                />
                            </div>

                            {/* Numerical Columns List */}
                            <div
                                className="revest-scrollbar"
                                style={{
                                    flex: 1,
                                    overflowY: 'auto',
                                    marginBottom: '12px'
                                }}
                            >
                                <div style={{ marginBottom: '12px' }}>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        marginBottom: '8px',
                                        padding: '8px',
                                    }}>
                                        <span style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.8)' }}>
                                            {selectedModel?.name || 'Table'}
                                        </span>
                                        <FiGrid size={14} style={{ color: 'rgba(255, 255, 255, 0.6)' }} />
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                        {filterDisplayColumns(fullColumnData.columns).filter(col => isNumericColumn(col, modelMetadata)).map((column) => (
                                            <button
                                                key={column}
                                                onClick={() => {
                                                    if (!selectedFunctionForColumn) return;

                                                    const stage = summarizationStages.find(s => s.id === selectedFunctionForColumn.stageId);
                                                    if (!stage) return;

                                                    // Check if function already exists (with or without column)
                                                    const existingIndex = stage.functions.findIndex(f => f.function === selectedFunctionForColumn.function);
                                                    if (existingIndex >= 0) {
                                                        // Update existing function with column
                                                        const updated = [...stage.functions];
                                                        updated[existingIndex] = {
                                                            function: selectedFunctionForColumn.function,
                                                            column: column
                                                        };
                                                        updateSummarizationStage(stage.id, { functions: updated });
                                                    } else {
                                                        // Add new function with selected column
                                                        const newFunctions = [...stage.functions, {
                                                            function: selectedFunctionForColumn.function,
                                                            column: column
                                                        }];
                                                        updateSummarizationStage(stage.id, { functions: newFunctions });
                                                    }
                                                    setIsSummarizeColumnSelectorOpen(false);
                                                    setSelectedFunctionForColumn(null);
                                                }}
                                                style={{
                                                    padding: '10px 12px',
                                                    background: 'rgba(255, 255, 255, 0.05)',
                                                    border: `1px solid ${getToolbarStyle(toolbarStyle).borderColor}`,
                                                    borderRadius: '6px',
                                                    color: getToolbarStyle(toolbarStyle).textColor,
                                                    cursor: 'pointer',
                                                    fontSize: '0.875rem',
                                                    textAlign: 'left',
                                                    transition: 'all 0.2s ease',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '8px'
                                                }}
                                                onMouseEnter={(e) => {
                                                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                                                }}
                                                onMouseLeave={(e) => {
                                                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                                                }}
                                            >
                                                <span>#</span>
                                                <span style={{ flex: 1 }}>{column}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {/* Column Selector Dropdown for Rules and Summarize Group By (rendered outside rule boxes) */}
                {openRuleColumnSelector && !openRuleColumnSelector.includes('-operator') && !openRuleColumnSelector.includes('-bool-value') && fullColumnData && (
                    <>
                        {/* Backdrop */}
                        <div
                            onClick={() => setOpenRuleColumnSelector(null)}
                            style={{
                                position: 'fixed',
                                top: 0,
                                left: 0,
                                right: 0,
                                bottom: 0,
                                backgroundColor: 'rgba(0, 0, 0, 0.3)',
                                zIndex: 9999,
                                backdropFilter: 'blur(2px)'
                            }}
                        />
                        {/* Dropdown */}
                        <div
                            onClick={(e) => e.stopPropagation()}
                            style={{
                                position: 'fixed',
                                top: '50%',
                                left: '50%',
                                transform: 'translate(-50%, -50%)',
                                zIndex: 10000,
                                width: '400px',
                                maxWidth: '90%',
                                background: getToolbarStyle(toolbarStyle).background,
                                border: `1px solid ${getToolbarStyle(toolbarStyle).borderColor}`,
                                borderRadius: '8px',
                                boxShadow: getToolbarStyle(toolbarStyle).shadow,
                                padding: '16px',
                                color: getToolbarStyle(toolbarStyle).textColor
                            }}
                        >
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginBottom: '12px'
                            }}>
                                <h3 style={{
                                    margin: 0,
                                    fontSize: '1rem',
                                    fontWeight: 600,
                                    color: getToolbarStyle(toolbarStyle).textColor
                                }}>
                                    {openRuleColumnSelector === 'summarize-groupby' ? 'Select Column to Group By' : 'Select Column'}
                                </h3>
                                <button
                                    onClick={() => setOpenRuleColumnSelector(null)}
                                    style={{
                                        background: 'rgba(255,255,255,0.1)',
                                        border: 'none',
                                        borderRadius: '4px',
                                        width: '24px',
                                        height: '24px',
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        cursor: 'pointer',
                                        color: getToolbarStyle(toolbarStyle).textColor,
                                    }}
                                >
                                    ×
                                </button>
                            </div>
                            <div
                                className="revest-scrollbar"
                                style={{
                                    maxHeight: '300px',
                                    overflowY: 'auto',
                                    marginBottom: '12px'
                                }}
                            >
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    {filterDisplayColumns(fullColumnData.columns).map((column) => (
                                        <button
                                            key={column}
                                            onClick={() => {
                                                // Handle summarize group by
                                                if (openRuleColumnSelector && openRuleColumnSelector.startsWith('summarize-groupby-')) {
                                                    const stageId = openRuleColumnSelector.replace('summarize-groupby-', '');
                                                    updateSummarizationStage(stageId, { groupByColumn: column });
                                                    setOpenRuleColumnSelector(null);
                                                    return;
                                                }
                                                // Extract rule ID from openRuleColumnSelector (remove any suffixes)
                                                const ruleId = openRuleColumnSelector?.split('-')[0];
                                                if (ruleId) {
                                                    updateRule(ruleId, 'selectedColumn', column);
                                                }
                                                setOpenRuleColumnSelector(null);
                                            }}
                                            style={{
                                                padding: '10px 12px',
                                                background: 'rgba(255, 255, 255, 0.05)',
                                                border: `1px solid ${getToolbarStyle(toolbarStyle).borderColor}`,
                                                borderRadius: '6px',
                                                color: getToolbarStyle(toolbarStyle).textColor,
                                                cursor: 'pointer',
                                                fontSize: '0.875rem',
                                                textAlign: 'left',
                                                transition: 'all 0.2s ease'
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                                            }}
                                        >
                                            {column}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {/* Operator Selector Modal for Rules */}
                {openRuleColumnSelector?.includes('-operator') && (() => {
                    const ruleId = openRuleColumnSelector.split('-')[0];
                    const currentRule = rules.find(r => r.id === ruleId);
                    if (!currentRule?.selectedColumn) return null;
                    const operatorOptions = getColumnOptions(currentRule.selectedColumn, modelMetadata);

                    return (
                        <>
                            {/* Backdrop */}
                            <div
                                onClick={() => setOpenRuleColumnSelector(null)}
                                style={{
                                    position: 'fixed',
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    bottom: 0,
                                    backgroundColor: 'rgba(0, 0, 0, 0.3)',
                                    zIndex: 9999,
                                    backdropFilter: 'blur(2px)'
                                }}
                            />
                            {/* Modal */}
                            <div
                                onClick={(e) => e.stopPropagation()}
                                style={{
                                    position: 'fixed',
                                    top: '50%',
                                    left: '50%',
                                    transform: 'translate(-50%, -50%)',
                                    zIndex: 10000,
                                    width: '400px',
                                    maxWidth: '90%',
                                    background: getToolbarStyle(toolbarStyle).background,
                                    border: `1px solid ${getToolbarStyle(toolbarStyle).borderColor}`,
                                    borderRadius: '8px',
                                    boxShadow: getToolbarStyle(toolbarStyle).shadow,
                                    padding: '16px',
                                    color: getToolbarStyle(toolbarStyle).textColor
                                }}
                            >
                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    marginBottom: '12px'
                                }}>
                                    <h3 style={{
                                        margin: 0,
                                        fontSize: '1rem',
                                        fontWeight: 600,
                                        color: getToolbarStyle(toolbarStyle).textColor
                                    }}>
                                        Select Operator
                                    </h3>
                                    <button
                                        onClick={() => setOpenRuleColumnSelector(null)}
                                        style={{
                                            background: 'rgba(255,255,255,0.1)',
                                            border: 'none',
                                            borderRadius: '4px',
                                            width: '24px',
                                            height: '24px',
                                            display: 'flex',
                                            justifyContent: 'center',
                                            alignItems: 'center',
                                            cursor: 'pointer',
                                            color: getToolbarStyle(toolbarStyle).textColor,
                                        }}
                                    >
                                        ×
                                    </button>
                                </div>
                                <div
                                    className="revest-scrollbar"
                                    style={{
                                        maxHeight: '300px',
                                        overflowY: 'auto',
                                        marginBottom: '12px'
                                    }}
                                >
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                        {operatorOptions.map((option) => (
                                            <button
                                                key={option}
                                                onClick={() => {
                                                    updateRule(ruleId, 'selectedOption', option);
                                                    setOpenRuleColumnSelector(null);
                                                }}
                                                style={{
                                                    padding: '10px 12px',
                                                    background: currentRule.selectedOption === option ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                                                    border: `1px solid ${currentRule.selectedOption === option ? 'rgba(255, 255, 255, 0.3)' : getToolbarStyle(toolbarStyle).borderColor}`,
                                                    borderRadius: '6px',
                                                    color: currentRule.selectedOption === option ? getToolbarStyle(toolbarStyle).textColor : 'rgba(255, 255, 255, 0.7)',
                                                    cursor: 'pointer',
                                                    fontSize: '0.875rem',
                                                    textAlign: 'left',
                                                    transition: 'all 0.2s ease'
                                                }}
                                                onMouseEnter={(e) => {
                                                    if (currentRule.selectedOption !== option) {
                                                        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                                                    }
                                                }}
                                                onMouseLeave={(e) => {
                                                    if (currentRule.selectedOption !== option) {
                                                        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                                                    }
                                                }}
                                            >
                                                {option}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </>
                    );
                })()}

                {/* Boolean Value Selector Modal for Rules */}
                {openRuleColumnSelector?.includes('-bool-value') && (() => {
                    const ruleId = openRuleColumnSelector.split('-')[0];
                    const currentRule = rules.find(r => r.id === ruleId);

                    return (
                        <>
                            {/* Backdrop */}
                            <div
                                onClick={() => setOpenRuleColumnSelector(null)}
                                style={{
                                    position: 'fixed',
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    bottom: 0,
                                    backgroundColor: 'rgba(0, 0, 0, 0.3)',
                                    zIndex: 9999,
                                    backdropFilter: 'blur(2px)'
                                }}
                            />
                            {/* Modal */}
                            <div
                                onClick={(e) => e.stopPropagation()}
                                style={{
                                    position: 'fixed',
                                    top: '50%',
                                    left: '50%',
                                    transform: 'translate(-50%, -50%)',
                                    zIndex: 10000,
                                    width: '400px',
                                    maxWidth: '90%',
                                    background: getToolbarStyle(toolbarStyle).background,
                                    border: `1px solid ${getToolbarStyle(toolbarStyle).borderColor}`,
                                    borderRadius: '8px',
                                    boxShadow: getToolbarStyle(toolbarStyle).shadow,
                                    padding: '16px',
                                    color: getToolbarStyle(toolbarStyle).textColor
                                }}
                            >
                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    marginBottom: '12px'
                                }}>
                                    <h3 style={{
                                        margin: 0,
                                        fontSize: '1rem',
                                        fontWeight: 600,
                                        color: getToolbarStyle(toolbarStyle).textColor
                                    }}>
                                        Select Value
                                    </h3>
                                    <button
                                        onClick={() => setOpenRuleColumnSelector(null)}
                                        style={{
                                            background: 'rgba(255,255,255,0.1)',
                                            border: 'none',
                                            borderRadius: '4px',
                                            width: '24px',
                                            height: '24px',
                                            display: 'flex',
                                            justifyContent: 'center',
                                            alignItems: 'center',
                                            cursor: 'pointer',
                                            color: getToolbarStyle(toolbarStyle).textColor,
                                        }}
                                    >
                                        ×
                                    </button>
                                </div>
                                <div
                                    className="revest-scrollbar"
                                    style={{
                                        maxHeight: '300px',
                                        overflowY: 'auto',
                                        marginBottom: '12px'
                                    }}
                                >
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                        {['True', 'False'].map((value) => (
                                            <button
                                                key={value}
                                                onClick={() => {
                                                    updateRule(ruleId, 'filterValue', value.toLowerCase());
                                                    setOpenRuleColumnSelector(null);
                                                }}
                                                style={{
                                                    padding: '10px 12px',
                                                    background: currentRule?.filterValue === value.toLowerCase() ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                                                    border: `1px solid ${currentRule?.filterValue === value.toLowerCase() ? 'rgba(255, 255, 255, 0.3)' : getToolbarStyle(toolbarStyle).borderColor}`,
                                                    borderRadius: '6px',
                                                    color: currentRule?.filterValue === value.toLowerCase() ? getToolbarStyle(toolbarStyle).textColor : 'rgba(255, 255, 255, 0.7)',
                                                    cursor: 'pointer',
                                                    fontSize: '0.875rem',
                                                    textAlign: 'left',
                                                    transition: 'all 0.2s ease'
                                                }}
                                                onMouseEnter={(e) => {
                                                    if (currentRule?.filterValue !== value.toLowerCase()) {
                                                        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                                                    }
                                                }}
                                                onMouseLeave={(e) => {
                                                    if (currentRule?.filterValue !== value.toLowerCase()) {
                                                        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                                                    }
                                                }}
                                            >
                                                {value}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </>
                    );
                })()}
                </div>

                {/* Fixed Footer - Divider and Save Button */}
                <div style={{
                    flexShrink: 0,
                    padding: '0 1.5rem'
                }}>
                    {/* Divider */}
                    <div style={{
                        marginTop: '1.5rem',
                        marginBottom: '1rem',
                        borderTop: `1px solid ${getToolbarStyle(toolbarStyle).borderColor}`
                    }} />

                    {/* Save Button */}
                    <div style={{
                        display: 'flex',
                        justifyContent: 'flex-start',
                        alignItems: 'center',
                        padding: '0 0 1rem 0',
                        flexDirection: 'column',
                        gap: '12px'
                    }}>
                {validateData && modelData && modelData.columns.length > 0 && modelData.rows.length > 0 && !validateData(modelData) && (
                    <div style={{
                        width: '100%',
                        padding: '10px 14px',
                        background: 'rgba(239, 68, 68, 0.15)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        borderRadius: '6px',
                        color: 'rgba(239, 68, 68, 0.9)',
                        fontSize: '0.875rem',
                        textAlign: 'left'
                    }}>
                        ⚠️ Placeholder requires exactly 1 column and 1 row. Current selection: {modelData.columns.length} column(s) × {modelData.rows.length} row(s)
                    </div>
                )}
                {validateStages && selectedModel && (summarizationStages.length === 0 || !validateStages(summarizationStages)) && (
                    <div style={{
                        width: '100%',
                        padding: '10px 14px',
                        background: 'rgba(239, 68, 68, 0.15)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        borderRadius: '6px',
                        color: 'rgba(239, 68, 68, 0.9)',
                        fontSize: '0.875rem',
                        textAlign: 'left'
                    }}>
                        ⚠️ Chart requires at least one summarization stage with a group by column selected. Please add a summarize stage and select a group by column.
                    </div>
                )}
                <button
                    onClick={() => {
                        if (modelData && modelData.columns.length > 0 && modelData.rows.length > 0) {
                            // Check validation if provided
                            if (validateData && !validateData(modelData)) {
                                return; // Don't save if validation fails
                            }
                            // Check stages validation if provided
                            if (validateStages && !validateStages(summarizationStages)) {
                                return; // Don't save if stages validation fails
                            }

                            // Transform rows from array format to object format
                            // Table component expects rows as objects with column keys
                            // Filter out RLS_ columns from the final output
                            const displayColumns = filterDisplayColumns(modelData.columns);
                            const displayIndices = getDisplayColumnIndices(modelData.columns);
                            
                            const normalizeColumnKey = (key: string): string => {
                                return key.toLowerCase().replace(/\s+/g, '_');
                            };

                            const transformedRows = modelData.rows.map(row => {
                                const rowObj: Record<string, any> = {};
                                displayColumns.forEach((col, displayIndex) => {
                                    const originalIndex = displayIndices[displayIndex];
                                    rowObj[normalizeColumnKey(col)] = row[originalIndex] ?? '';
                                });
                                return rowObj;
                            });

                            // Get the group by column from the last summarization stage
                            const lastStage = summarizationStages.length > 0 ? summarizationStages[summarizationStages.length - 1] : null;
                            const groupByColumn = lastStage?.groupByColumn || null;

                            onDataFiltered({
                                columns: displayColumns,
                                rows: transformedRows,
                                groupByColumn: groupByColumn
                            });
                            onClose();
                        }
                    }}
                    disabled={!modelData || modelData.columns.length === 0 || modelData.rows.length === 0 || (validateData && modelData && !validateData(modelData)) || (validateStages && summarizationStages.length > 0 && !validateStages(summarizationStages))}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '12px 24px',
                        background: (modelData && modelData.columns.length > 0 && modelData.rows.length > 0 && (!validateData || validateData(modelData)) && (!validateStages || summarizationStages.length === 0 || validateStages(summarizationStages)))
                            ? 'rgba(34, 197, 94, 0.2)'
                            : 'rgba(255, 255, 255, 0.05)',
                        border: `1px solid ${(modelData && modelData.columns.length > 0 && modelData.rows.length > 0 && (!validateData || validateData(modelData)) && (!validateStages || summarizationStages.length === 0 || validateStages(summarizationStages)))
                            ? 'rgba(34, 197, 94, 0.4)'
                            : (getToolbarStyle(toolbarStyle).borderColor || 'rgba(255, 255, 255, 0.2)')}`,
                        borderRadius: '8px',
                        color: (modelData && modelData.columns.length > 0 && modelData.rows.length > 0 && (!validateData || validateData(modelData)) && (!validateStages || summarizationStages.length === 0 || validateStages(summarizationStages)))
                            ? 'rgba(34, 197, 94, 0.9)'
                            : 'rgba(255, 255, 255, 0.4)',
                        cursor: (modelData && modelData.columns.length > 0 && modelData.rows.length > 0 && (!validateData || validateData(modelData)) && (!validateStages || summarizationStages.length === 0 || validateStages(summarizationStages))) ? 'pointer' : 'not-allowed',
                        fontSize: '0.9rem',
                        fontWeight: 500,
                        transition: 'all 0.2s ease',
                        opacity: (modelData && modelData.columns.length > 0 && modelData.rows.length > 0 && (!validateData || validateData(modelData)) && (!validateStages || summarizationStages.length === 0 || validateStages(summarizationStages))) ? 1 : 0.5
                    }}
                    onMouseEnter={(e) => {
                        if (modelData && modelData.columns.length > 0 && modelData.rows.length > 0 && (!validateData || validateData(modelData)) && (!validateStages || summarizationStages.length === 0 || validateStages(summarizationStages))) {
                            e.currentTarget.style.background = 'rgba(34, 197, 94, 0.3)';
                            e.currentTarget.style.borderColor = 'rgba(34, 197, 94, 0.5)';
                        }
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.background = (modelData && modelData.columns.length > 0 && modelData.rows.length > 0 && (!validateData || validateData(modelData)))
                            ? 'rgba(34, 197, 94, 0.2)'
                            : 'rgba(255, 255, 255, 0.05)';
                        e.currentTarget.style.borderColor = (modelData && modelData.columns.length > 0 && modelData.rows.length > 0 && (!validateData || validateData(modelData)))
                            ? 'rgba(34, 197, 94, 0.4)'
                            : (getToolbarStyle(toolbarStyle).borderColor || 'rgba(255, 255, 255, 0.2)');
                    }}
                >
                    <FiSave size={18} />
                    <span>Save</span>
                </button>
                    </div>
                </div>
            </div>
        </div>
    );

    // If tabs are provided, convert them to StyledPopup format
    // Otherwise, render main content as children
    const styledPopupTabs = tabs ? tabs.map(tab => ({
        id: tab.id,
        label: tab.label,
        // If the tab is 'data-source', use the main content, otherwise use the tab's content
        content: tab.id === 'data-source' ? renderMainContent() : tab.content
    })) : undefined;

    return (
        <>
            <StyledPopup
                isOpen={isOpen}
                onClose={onClose}
                title={title}
                toolbarStyle={toolbarStyle}
                tabs={styledPopupTabs}
                defaultTab={defaultTab}
                height={tabs && tabs.length > 0 ? '80vh' : '80vh'}
                maxHeight={tabs && tabs.length > 0 ? '80vh' : '80vh'}
            >
                {!tabs && renderMainContent()}
            </StyledPopup>

            {/* RLS Error Alert Popup */}
            <StyledPopup
                isOpen={showRLSErrorPopup}
                onClose={() => setShowRLSErrorPopup(false)}
                title="Model Access Error"
                width="auto"
                maxWidth="500px"
                height="auto"
                maxHeight="300px"
                toolbarStyle={toolbarStyle}
            >
                <div style={{ padding: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                        <IoAlertCircle style={{ fontSize: '1.875rem', color: '#ef4444', flexShrink: 0, marginTop: '0.25rem' }} />
                        <div style={{ flex: 1 }}>
                            <p style={{ color: 'rgba(255, 255, 255, 0.9)', fontSize: '1.125rem', lineHeight: '1.75', margin: 0 }}>
                                This model can't be viewed, contact with administrator. (Error code: A-001)
                            </p>
                        </div>
                    </div>
                </div>
            </StyledPopup>
        </>
    );
};
