import { useCallback, useState } from "react";
import { SummarizationStage } from "../types";
import {
    buildAggregationsFromFunctions as buildAggregationsFromFunctionsUtil,
    buildGroupBy as buildGroupByUtil,
    buildNestedQueryForStages as buildNestedQueryForStagesUtil,
    FieldRef
} from "../utils/metabaseQueryBuilder";

/**
 * Hook to manage summarization stages state and operations
 *
 * @param getColumnFieldRef - Function to get field reference for a column (depends on modelMetadata)
 * @param onStageChange - Optional callback when stages change (for cleanup operations)
 * @returns Object containing summarization state and handlers
 */
export const useSummarization = (
    getColumnFieldRef?: (columnName: string) => any[] | null,
    onStageChange?: (stages: SummarizationStage[]) => void | Promise<void>
) => {
    const [summarizationStages, setSummarizationStages] = useState<SummarizationStage[]>([]);
    const [isSummarizeFunctionDropdownOpen, setIsSummarizeFunctionDropdownOpen] = useState<string | null>(null);
    const [selectedFunctionForColumn, setSelectedFunctionForColumn] = useState<{ stageId: string; function: string } | null>(null);
    const [isSummarizeColumnSelectorOpen, setIsSummarizeColumnSelectorOpen] = useState(false);

    /**
     * Add a new summarization stage
     */
    const addSummarizationStage = useCallback(() => {
        const newStage: SummarizationStage = {
            id: Date.now().toString(),
            functions: [],
            groupByColumn: null,
            expanded: true,
        };
        setSummarizationStages(prevStages => {
            const updated = [...prevStages, newStage];
            onStageChange?.(updated);
            return updated;
        });
    }, [onStageChange]);

    /**
     * Update a specific summarization stage
     */
    const updateSummarizationStage = useCallback((stageId: string, updatedValues: Partial<SummarizationStage>) => {
        setSummarizationStages(prevStages => {
            const updated = prevStages.map(stage =>
                stage.id === stageId ? { ...stage, ...updatedValues } : stage
            );
            onStageChange?.(updated);
            return updated;
        });
    }, [onStageChange]);

    /**
     * Remove a summarization stage (only allows removing the last stage)
     */
    const removeSummarizationStage = useCallback(async (stageId: string) => {
        const stageIndex = summarizationStages.findIndex(s => s.id === stageId);
        if (stageIndex === -1) return;

        // Check if this is the last stage
        const isLastStage = stageIndex === summarizationStages.length - 1;
        if (!isLastStage) {
            console.warn("Can only remove the last stage. Please remove stages in order from the end.");
            return;
        }

        // Remove only the last stage
        const remainingStages = summarizationStages.slice(0, stageIndex);
        setSummarizationStages(remainingStages);

        if (onStageChange) {
            await onStageChange(remainingStages);
        }
    }, [summarizationStages, onStageChange]);

    /**
     * Toggle the expanded state of a summarization stage
     */
    const toggleSummarizationStage = useCallback((stageId: string) => {
        updateSummarizationStage(stageId, {
            expanded: !summarizationStages.find(s => s.id === stageId)?.expanded
        });
    }, [summarizationStages, updateSummarizationStage]);

    /**
     * Check if a function requires a column selection
     */
    const functionRequiresColumn = useCallback((funcName: string): boolean => {
        return funcName.includes(' of ...') &&
            funcName !== 'Count of rows' &&
            funcName !== 'Cumulative count of rows';
    }, []);

    /**
     * Build aggregation expressions from a stage's functions
     */
    const buildAggregationsFromFunctions = useCallback((stage: SummarizationStage, useFieldNameReference?: boolean): any[] | null => {
        if (stage.functions.length === 0 || !getColumnFieldRef) return null;
        return buildAggregationsFromFunctionsUtil(stage, getColumnFieldRef, useFieldNameReference || false);
    }, [getColumnFieldRef]);

    /**
     * Build group-by expression from a stage
     */
    const buildGroupBy = useCallback((stage: SummarizationStage): FieldRef[] | null => {
        if (!stage.groupByColumn || !getColumnFieldRef) return null;
        return buildGroupByUtil(stage, getColumnFieldRef);
    }, [getColumnFieldRef]);

    /**
     * Build columns array from a stage (for column selection)
     */
    const buildColumnsFromStage = useCallback((stage: SummarizationStage): string[] => {
        const cols: string[] = [];
        if (stage.groupByColumn) {
            cols.push(stage.groupByColumn);
        }
        stage.functions.forEach((funcObj) => {
            if (funcObj.function === 'Count of rows' || funcObj.function === 'Cumulative count of rows') {
                cols.push('Count');
            } else if (funcObj.column) {
                const funcName = funcObj.function.replace(' of ...', '');
                cols.push(`${funcName} of ${funcObj.column}`);
            }
        });
        return cols;
    }, []);

    /**
     * Get aggregation field reference for a column name
     * Used for building filters on aggregated columns
     */
    const getAggregationFieldRef = useCallback((
        columnName: string,
        stage?: SummarizationStage,
        allStages?: SummarizationStage[]
    ): any[] | null => {
        if (!getColumnFieldRef) {
            return null;
        }

        const stagesToUse = allStages || summarizationStages;
        const stagesToCheck = stage
            ? [stage]
            : stagesToUse.filter(s => s.functions.length > 0);

        if (stagesToCheck.length === 0) {
            return null;
        }

        const targetStage = stagesToCheck[stagesToCheck.length - 1];
        const aggregations = buildAggregationsFromFunctions(targetStage);

        if (!aggregations || aggregations.length === 0) {
            return null;
        }

        // Match the column name to find which aggregation it corresponds to
        for (let i = 0; i < targetStage.functions.length; i++) {
            const funcObj = targetStage.functions[i];
            const func = funcObj.function;
            const column = funcObj.column;

            let expectedColumnName: string;
            if (func === 'Count of rows' || func === 'Cumulative count of rows') {
                expectedColumnName = 'Count';
            } else if (column) {
                const funcName = func.replace(' of ...', '');
                expectedColumnName = `${funcName} of ${column}`;
            } else {
                continue;
            }

            if (expectedColumnName === columnName) {
                if (aggregations[i]) {
                    return aggregations[i];
                }
                return ["aggregation", i];
            }
        }
        return null;
    }, [summarizationStages, buildAggregationsFromFunctions, getColumnFieldRef]);

    /**
     * Build nested query for multiple stages
     * This is a utility function that can be used with external dependencies
     */
    const buildNestedQueryForStages = useCallback((
        stages: SummarizationStage[],
        options: {
            sourceTable: string;
            databaseId: number;
            filters?: any[];
            preAggFilters?: any[];
            postAggFilters?: any[];
            rowLimit?: number;
        },
        modelQuery?: any // Optional: The model's dataset_query.query if source is a model card
    ): any => {
        if (!options || !getColumnFieldRef) return null;

        return buildNestedQueryForStagesUtil(
            stages,
            options,
            (stage: SummarizationStage, useFieldNameReference?: boolean) => buildAggregationsFromFunctionsUtil(stage, getColumnFieldRef, useFieldNameReference || false),
            (stage: SummarizationStage) => buildGroupBy(stage),
            modelQuery
        );
    }, [buildAggregationsFromFunctions, buildGroupBy, getColumnFieldRef]);

    /**
     * Reset all summarization stages
     */
    const resetSummarizationStages = useCallback(() => {
        setSummarizationStages([]);
        setIsSummarizeFunctionDropdownOpen(null);
        setSelectedFunctionForColumn(null);
        setIsSummarizeColumnSelectorOpen(false);
        onStageChange?.([]);
    }, [onStageChange]);

    return {
        // State
        summarizationStages,
        isSummarizeFunctionDropdownOpen,
        selectedFunctionForColumn,
        isSummarizeColumnSelectorOpen,

        // Setters
        setSummarizationStages,
        setIsSummarizeFunctionDropdownOpen,
        setSelectedFunctionForColumn,
        setIsSummarizeColumnSelectorOpen,

        // Stage management
        addSummarizationStage,
        removeSummarizationStage,
        updateSummarizationStage,
        toggleSummarizationStage,
        resetSummarizationStages,

        // Query building utilities
        buildAggregationsFromFunctions,
        buildGroupBy,
        buildColumnsFromStage,
        buildNestedQueryForStages,
        getAggregationFieldRef,

        // Utilities
        functionRequiresColumn,
    };
};

