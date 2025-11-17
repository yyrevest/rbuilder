import { useCallback, useEffect, useState } from "react";
import {
    getMetabaseDataFromRawQuery,
    getMetabaseModelData,
    getMetabaseModelMetadata,
    getMetabaseModels,
    MetabaseModel,
    MetabaseQueryResult
} from "../../../../utils/metabase";
import { ColumnData } from "../types";
import { addRLSToPreAggFilters, hasSupportedRLSColumn } from "../utils/rlsFilters";

/**
 * Hook to manage Metabase data fetching and state
 *
 * @param isOpen - Whether the component is open (used to trigger initial model fetch)
 * @param onModelSelect - Optional callback when a model is selected
 * @param onDataLoad - Optional callback when data is loaded
 * @returns Object containing Metabase state and handlers
 */
export const useMetabase = (
    isOpen: boolean,
    onModelSelect?: (model: MetabaseModel, data: ColumnData, metadata: any) => void | Promise<void>,
    onDataLoad?: (data: ColumnData, metadata: any) => void | Promise<void>
) => {
    const [metabaseModels, setMetabaseModels] = useState<MetabaseModel[]>([]);
    const [selectedModel, setSelectedModel] = useState<MetabaseModel | null>(null);
    const [modelData, setModelData] = useState<ColumnData | null>(null);
    const [modelMetadata, setModelMetadata] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingModels, setIsLoadingModels] = useState(false);
    const [error, setError] = useState<string | null>(null);

    /**
     * Fetch available Metabase models
     */
    const fetchModels = useCallback(async () => {
        setIsLoadingModels(true);
        setError(null);
        try {
            const models = await getMetabaseModels();
            setMetabaseModels(models);
            setError(null);
        } catch (err) {
            console.error("Error fetching Metabase models:", err);
            setError("Failed to fetch models");
        } finally {
            setIsLoadingModels(false);
        }
    }, []);

    /**
     * Get column field reference from metadata
     * Helper function to build field references for RLS filters
     */
    const getColumnFieldRefFromMetadata = (metadata: any, columnName: string): any[] | null => {
        if (!metadata?.result_metadata) return null;
        const column = metadata.result_metadata.find((col: any) =>
            (col['display-name'] || col.display_name) === columnName
        );
        if (!column) return null;
        const fieldRef = column.field_ref || column['field-ref'];
        const baseType = column?.base_type || column?.['base-type'];
        if (!fieldRef || !baseType) return null;
        if (fieldRef && Array.isArray(fieldRef) && fieldRef[0] === 'field') {
            return fieldRef;
        }
        const fieldId = column.id || fieldRef?.[1];
        if (!fieldId) return null;
        return ["field", fieldId, { "base-type": baseType }];
    };

    /**
     * Select a model and fetch its data and metadata
     * First fetches metadata to build RLS filters, then fetches data with filters applied
     */
    const selectModel = useCallback(async (modelId: string | number) => {
        const model = metabaseModels.find(m => m.id.toString() === modelId.toString());
        if (!model) {
            setError(`Model with ID ${modelId} not found`);
            return;
        }

        setSelectedModel(model);
        setIsLoading(true);
        setModelData(null);
        setError(null);

        try {
            // Step 1: Fetch metadata first to get columns
            const metadata = await getMetabaseModelMetadata(model.id.toString());
            setModelMetadata(metadata);

            const columns = metadata?.result_metadata?.map((col: any) => col['display-name'] || col.display_name) || [];

            // Step 1.5: Check if model has at least one supported RLS column
            // If not, still call the callback so it can show the error popup
            const hasSupportedRLS = hasSupportedRLSColumn(columns);
            
            if (!hasSupportedRLS) {
                // Create empty column data to pass to callback for error handling
                const emptyColumnData: ColumnData = {
                    columns,
                    rows: []
                };
                
                // Call callback so it can handle the error (show popup, etc.)
                if (onModelSelect) {
                    await onModelSelect(model, emptyColumnData, metadata);
                }
                return; // Don't fetch data if no RLS columns
            }

            // Step 2: Build RLS filters based on metadata columns
            const getColumnFieldRef = (columnName: string) => getColumnFieldRefFromMetadata(metadata, columnName);
            const rlsFilters = addRLSToPreAggFilters([], columns, getColumnFieldRef);

            // Step 3: Fetch data with RLS filters already applied
            const data = await getMetabaseModelData(model, rlsFilters.length > 0 ? rlsFilters : undefined);

            const columnData: ColumnData = {
                columns,
                rows: data.rows || data || []
            };

            setModelData(columnData);

            // Call callbacks
            if (onModelSelect) {
                await onModelSelect(model, columnData, metadata);
            }
            if (onDataLoad) {
                await onDataLoad(columnData, metadata);
            }
        } catch (err) {
            console.error("❌ [selectModel] Error fetching model data or metadata:", err);
            setError("Failed to fetch model data");
        } finally {
            setIsLoading(false);
        }
    }, [metabaseModels, onModelSelect, onDataLoad]);

    /**
     * Fetch model data with filters, aggregations, and row limit
     */
    const fetchModelData = useCallback(async (
        model: MetabaseModel,
        options?: {
            filters?: any[];
            limit?: number | null;
            aggregation?: any[];
            groupBy?: any[];
        }
    ): Promise<MetabaseQueryResult> => {
        setIsLoading(true);
        setError(null);

        try {
            const result = await getMetabaseModelData(
                model,
                options?.filters,
                options?.limit,
                options?.aggregation,
                options?.groupBy
            );
            return result;
        } catch (err) {
            console.error("Error fetching model data:", err);
            setError("Failed to fetch model data");
            return { rows: [], columns: [] };
        } finally {
            setIsLoading(false);
        }
    }, []);

    /**
     * Fetch data from a raw query
     */
    const fetchRawQuery = useCallback(async (queryObject: any): Promise<MetabaseQueryResult> => {
        setIsLoading(true);
        setError(null);

        try {
            const result = await getMetabaseDataFromRawQuery(queryObject);
            return result;
        } catch (err) {
            console.error("Error fetching raw query data:", err);
            setError("Failed to fetch query data");
            return { rows: [], columns: [] };
        } finally {
            setIsLoading(false);
        }
    }, []);

    /**
     * Update model data manually (useful after applying filters, column selection, etc.)
     */
    const updateModelData = useCallback((data: ColumnData | null) => {
        setModelData(data);
    }, []);

    /**
     * Get column metadata
     */
    const getColumnMetadata = useCallback((columnName: string): { displayName?: string; baseType?: string; isAggregation?: boolean } | null => {
        if (!modelMetadata?.result_metadata) return null;

        const column = modelMetadata.result_metadata.find((col: any) =>
            (col['display-name'] || col.display_name) === columnName
        );

        if (!column) return null;

        const source = column.source || column?.lib?.source;
        const isAggregation = source === 'aggregation' || source === 'source/aggregations';
        const baseType = column?.base_type || column?.['base-type'];
        const displayName = column['display-name'] || column.display_name;

        return { displayName, baseType, isAggregation };
    }, [modelMetadata]);

    /**
     * Get column field reference from metadata
     * @param columnName - The column name to get field reference for
     * @param useFieldNameReference - If true, for aggregated columns, return field reference by name instead of aggregation index (for source-table approach)
     */
    const getColumnFieldRef = useCallback((columnName: string, useFieldNameReference: boolean = false): any[] | null => {
        if (!modelMetadata?.result_metadata) {
            return null;
        }

        const column = modelMetadata.result_metadata.find((col: any) =>
            (col['display-name'] || col.display_name) === columnName
        );

        if (!column) {
            return null;
        }

        // Check if this is an aggregation column (already aggregated)
        const source = column.source || column?.lib?.source;
        const fieldRef = column.field_ref || column['field-ref'];
        const baseType = column?.base_type || column?.['base-type'];
        const displayName = column['display-name'] || column.display_name;

        // If this is already an aggregation column from a model, we have two options:
        // 1. Return the aggregation reference ["aggregation", 0] (for source-query)
        // 2. Reference by field name with base-type (for source-table: card__)
        if (source === 'aggregation' || source === 'source/aggregations' || (fieldRef && Array.isArray(fieldRef) && fieldRef[0] === 'aggregation')) {
            if (useFieldNameReference && displayName && baseType) {
                // For source-table approach: reference by field name
                // Try using column name first, fall back to display name if needed
                const columnName = column.name || column['lib/deduplicated-name'] || column['lib/original-name'];
                const fieldNameToUse = columnName || displayName;
                return [
                    "field",
                    fieldNameToUse,
                    { "base-type": baseType }
                ];
            } else {
                // For source-query approach: return aggregation reference
                return fieldRef;
            }
        }

        // For regular field columns, build the field reference
        const fieldId = column.id || column?.['field-ref']?.[1] || fieldRef?.[1];

        if (!fieldId || !baseType) {
            return null;
        }

        // Build field reference for regular fields
        // Check if field_ref already exists and is properly formatted
        if (fieldRef && Array.isArray(fieldRef) && fieldRef[0] === 'field') {
            return fieldRef;
        }

        // Build new field reference
        const newFieldRef = [
            "field",
            fieldId,
            {
                "base-type": baseType
            }
        ];

        // If there's a join-alias in the original field_ref, preserve it
        if (fieldRef && Array.isArray(fieldRef) && fieldRef.length > 2 && fieldRef[2] && fieldRef[2]['join-alias']) {
            newFieldRef[2]['join-alias'] = fieldRef[2]['join-alias'];
        }

        return newFieldRef;
    }, [modelMetadata]);

    /**
     * Extract column names from metadata
     */
    const getColumnNames = useCallback((): string[] => {
        if (!modelMetadata?.result_metadata) return [];
        return modelMetadata.result_metadata.map((col: any) => col['display-name'] || col.display_name);
    }, [modelMetadata]);

    /**
     * Reset all state
     */
    const reset = useCallback(() => {
        setSelectedModel(null);
        setModelData(null);
        setModelMetadata(null);
        setError(null);
    }, []);

    /**
     * Fetch models when component opens
     */
    useEffect(() => {
        if (isOpen) {
            fetchModels();
        }
    }, [isOpen, fetchModels]);

    return {
        // State
        metabaseModels,
        selectedModel,
        modelData,
        modelMetadata,
        isLoading,
        isLoadingModels,
        error,

        // Setters
        setMetabaseModels,
        setSelectedModel,
        setModelData: updateModelData,
        setModelMetadata,
        setIsLoading,

        // Actions
        fetchModels,
        selectModel,
        fetchModelData,
        fetchRawQuery,
        reset,

        // Utilities
        getColumnFieldRef,
        getColumnNames,
    };
};

