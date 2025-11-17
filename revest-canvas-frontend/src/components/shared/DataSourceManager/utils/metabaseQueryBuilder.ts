/**
 * Utility functions for building Metabase query structures
 * These are pure functions that take parameters and return query objects
 */

import { Rule, SummarizationFunction, SummarizationStage } from "../types";
import { isBooleanColumn, isDateColumn } from "./columnUtils";

/**
 * Type for field reference (Metabase field reference array)
 */
export type FieldRef = any[];

/**
 * Type for aggregation expression
 */
export type AggregationExpression = any[];

/**
 * Options for building nested queries
 */
export interface NestedQueryOptions {
    sourceTable: string;
    databaseId: number;
    filters?: any[];
    preAggFilters?: any[];
    postAggFilters?: any[];
    rowLimit?: number;
}

/**
 * Build filter expressions from rules
 *
 * @param rules - Array of filter rules
 * @param getColumnFieldRef - Function to get field reference for a column
 * @param getAggregationFieldRef - Function to get aggregation field reference (for aggregated columns)
 * @param modelMetadata - Model metadata for column type checks
 * @returns Array of filter expressions
 */
export const buildFiltersFromRules = (
    rules: Rule[],
    getColumnFieldRef: (columnName: string) => FieldRef | null,
    getAggregationFieldRef?: (columnName: string, stage?: SummarizationStage, allStages?: SummarizationStage[]) => FieldRef | null,
    modelMetadata?: any,
    stagesToUse?: SummarizationStage[]
): any[] => {
    const filters: any[] = [];

    rules.forEach(rule => {
        if (!rule.selectedColumn || !rule.selectedOption) return;

        // Try to get field ref - first check if it's an aggregated column
        let fieldRef: FieldRef | null = null;
        if (getAggregationFieldRef) {
            fieldRef = getAggregationFieldRef(rule.selectedColumn, undefined, stagesToUse);
        }

        // If not aggregated, try to get from original metadata
        if (!fieldRef) {
            fieldRef = getColumnFieldRef(rule.selectedColumn);
        }

        if (!fieldRef) return;

        const filterExpression = buildFilterExpression(rule, fieldRef, modelMetadata);

        if (filterExpression && filterExpression.length > 0) {
            filters.push(filterExpression);
        }
    });

    return filters;
};

/**
 * Build a single filter expression from a rule
 *
 * @param rule - The filter rule
 * @param fieldRef - Field reference for the column
 * @param modelMetadata - Model metadata for column type checks
 * @returns Filter expression array or null
 */
export const buildFilterExpression = (
    rule: Rule,
    fieldRef: FieldRef,
    modelMetadata?: any
): any[] | null => {
    if (!rule.selectedOption) return null;

    let filterExpression: any[] = [];

    switch (rule.selectedOption) {
        // Shared options
        case 'Is empty':
            filterExpression = ["is-null", fieldRef];
            break;
        case 'Not empty':
            filterExpression = ["not-null", fieldRef];
            break;

        // Comparison options
        case 'Equal to':
            if (rule.filterValue) {
                const isBoolean = modelMetadata ? isBooleanColumn(rule.selectedColumn || '', modelMetadata) : false;
                if (isBoolean) {
                    const boolValue = rule.filterValue === 'true' || rule.filterValue === 'True';
                    filterExpression = ["=", fieldRef, boolValue];
                } else {
                    const numValue = parseFloat(rule.filterValue);
                    filterExpression = ["=", fieldRef, isNaN(numValue) ? rule.filterValue : numValue];
                }
            }
            break;
        case 'Not equal to':
            if (rule.filterValue) {
                const isBoolean = modelMetadata ? isBooleanColumn(rule.selectedColumn || '', modelMetadata) : false;
                if (isBoolean) {
                    const boolValue = rule.filterValue === 'true' || rule.filterValue === 'True';
                    filterExpression = ["!=", fieldRef, boolValue];
                } else {
                    const numValue = parseFloat(rule.filterValue);
                    filterExpression = ["!=", fieldRef, isNaN(numValue) ? rule.filterValue : numValue];
                }
            }
            break;
        case 'Greater than':
            if (rule.filterValue) {
                const numValue = parseFloat(rule.filterValue);
                filterExpression = [">", fieldRef, isNaN(numValue) ? rule.filterValue : numValue];
            }
            break;
        case 'Less than':
            if (rule.filterValue) {
                const numValue = parseFloat(rule.filterValue);
                filterExpression = ["<", fieldRef, isNaN(numValue) ? rule.filterValue : numValue];
            }
            break;
        case 'Greater than or equal to':
            if (rule.filterValue) {
                const numValue = parseFloat(rule.filterValue);
                filterExpression = [">=", fieldRef, isNaN(numValue) ? rule.filterValue : numValue];
            }
            break;
        case 'Less than or equal to':
            if (rule.filterValue) {
                const numValue = parseFloat(rule.filterValue);
                filterExpression = ["<=", fieldRef, isNaN(numValue) ? rule.filterValue : numValue];
            }
            break;
        case 'Between':
            if (rule.filterValue && rule.filterValue2) {
                const isDate = modelMetadata ? isDateColumn(rule.selectedColumn || '', modelMetadata) : false;
                const isAggregatedColumn = Array.isArray(fieldRef) && fieldRef[0] === 'aggregation';

                if (isDate) {
                    filterExpression = ["between", fieldRef, rule.filterValue, rule.filterValue2];
                } else {
                    const numValue1 = parseFloat(rule.filterValue);
                    const numValue2 = parseFloat(rule.filterValue2);

                    if (isAggregatedColumn) {
                        const val1 = isNaN(numValue1) ? parseFloat(rule.filterValue) || 0 : numValue1;
                        const val2 = isNaN(numValue2) ? parseFloat(rule.filterValue2) || 0 : numValue2;
                        const minVal = Math.min(val1, val2);
                        const maxVal = Math.max(val1, val2);
                        filterExpression = ["and",
                            [">=", fieldRef, minVal],
                            ["<=", fieldRef, maxVal]
                        ];
                    } else {
                        filterExpression = ["between", fieldRef,
                            isNaN(numValue1) ? rule.filterValue : numValue1,
                            isNaN(numValue2) ? rule.filterValue2 : numValue2
                        ];
                    }
                }
            }
            break;

        // Date operators
        case 'On':
            if (rule.filterValue) {
                filterExpression = ["=", fieldRef, rule.filterValue];
            }
            break;
        case 'Before':
            if (rule.filterValue) {
                filterExpression = ["<", fieldRef, rule.filterValue];
            }
            break;
        case 'After':
            if (rule.filterValue) {
                filterExpression = [">", fieldRef, rule.filterValue];
            }
            break;

        // Relative date operators
        case 'Today':
            filterExpression = ["time-interval", fieldRef, "current", "day"];
            break;
        case 'Yesterday':
            filterExpression = ["time-interval", fieldRef, -1, "day"];
            break;
        case 'Previous week':
            filterExpression = ["time-interval", fieldRef, -1, "week"];
            break;
        case 'Previous 7 days':
            filterExpression = ["time-interval", fieldRef, -7, "day"];
            break;
        case 'Previous 30 days':
            filterExpression = ["time-interval", fieldRef, -30, "day"];
            break;
        case 'Previous month':
            filterExpression = ["time-interval", fieldRef, -1, "month"];
            break;
        case 'Previous 3 months':
            filterExpression = ["time-interval", fieldRef, -3, "month"];
            break;
        case 'Previous 12 months':
            filterExpression = ["time-interval", fieldRef, -12, "month"];
            break;

        // Text operators
        case 'Is':
            if (rule.filterValue) {
                filterExpression = ["=", fieldRef, rule.filterValue];
            }
            break;
        case 'Is not':
            if (rule.filterValue) {
                filterExpression = ["!=", fieldRef, rule.filterValue];
            }
            break;
        case 'Contains':
            if (rule.filterValue) {
                filterExpression = ["contains", fieldRef, rule.filterValue];
            }
            break;
        case 'Does not contain':
            if (rule.filterValue) {
                filterExpression = ["does-not-contain", fieldRef, rule.filterValue];
            }
            break;
        case 'Starts with':
            if (rule.filterValue) {
                filterExpression = ["starts-with", fieldRef, rule.filterValue];
            }
            break;
        case 'Ends with':
            if (rule.filterValue) {
                filterExpression = ["ends-with", fieldRef, rule.filterValue];
            }
            break;

        default:
            return null;
    }

    return filterExpression.length > 0 ? filterExpression : null;
};

/**
 * Build aggregation expressions from a stage's functions
 *
 * @param stage - The summarization stage
 * @param getColumnFieldRef - Function to get field reference for a column
 * @returns Array of aggregation expressions or null
 */
export const buildAggregationsFromFunctions = (
    stage: SummarizationStage,
    getColumnFieldRef: (columnName: string, useFieldNameReference?: boolean) => FieldRef | null,
    useFieldNameReference: boolean = false
): AggregationExpression[] | null => {
    if (stage.functions.length === 0) {
        return null;
    }

    const aggregations: AggregationExpression[] = [];

    stage.functions.forEach((funcObj) => {
        const aggregation = buildAggregationFromFunction(funcObj, (colName: string) => getColumnFieldRef(colName, useFieldNameReference));
        if (aggregation) {
            aggregations.push(aggregation);
        }
    });

    return aggregations.length > 0 ? aggregations : null;
};

/**
 * Build a single aggregation expression from a function
 *
 * @param funcObj - The summarization function object
 * @param getColumnFieldRef - Function to get field reference for a column
 * @returns Aggregation expression or null
 */
export const buildAggregationFromFunction = (
    funcObj: SummarizationFunction,
    getColumnFieldRef: (columnName: string) => FieldRef | null
): AggregationExpression | null => {
    const func = funcObj.function;
    const column = funcObj.column;

    if (func === 'Count of rows') {
        return ["count"];
    } else if (func === 'Sum of ...') {
        if (column) {
            const fieldRef = getColumnFieldRef(column);
            if (fieldRef) {
                return ["sum", fieldRef];
            }
        }
    } else if (func === 'Average of ...') {
        if (column) {
            const fieldRef = getColumnFieldRef(column);
            if (fieldRef) {
                return ["avg", fieldRef];
            }
        }
    } else if (func === 'Median of ...') {
        if (column) {
            const fieldRef = getColumnFieldRef(column);
            if (fieldRef) return ["median", fieldRef];
        }
    } else if (func === 'Number of distinct values of ...') {
        if (column) {
            const fieldRef = getColumnFieldRef(column);
            if (fieldRef) return ["distinct", fieldRef];
        }
    } else if (func === 'Cumulative sum of ...') {
        if (column) {
            const fieldRef = getColumnFieldRef(column);
            if (fieldRef) return ["cum-sum", fieldRef];
        }
    } else if (func === 'Cumulative count of rows') {
        return ["cum-count"];
    } else if (func === 'Standard deviation of ...') {
        if (column) {
            const fieldRef = getColumnFieldRef(column);
            if (fieldRef) return ["stddev", fieldRef];
        }
    } else if (func === 'Minimum of ...') {
        if (column) {
            const fieldRef = getColumnFieldRef(column);
            if (fieldRef) return ["min", fieldRef];
        }
    } else if (func === 'Maximum of ...') {
        if (column) {
            const fieldRef = getColumnFieldRef(column);
            if (fieldRef) return ["max", fieldRef];
        }
    }

    return null;
};

/**
 * Build group-by expression from a stage
 *
 * @param stage - The summarization stage
 * @param getColumnFieldRef - Function to get field reference for a column
 * @returns Array with field reference or null
 */
export const buildGroupBy = (
    stage: SummarizationStage,
    getColumnFieldRef: (columnName: string) => FieldRef | null
): FieldRef[] | null => {
    if (!stage.groupByColumn) return null;

    const fieldRef = getColumnFieldRef(stage.groupByColumn);
    if (!fieldRef) return null;

    return [fieldRef];
};

/**
 * Separate filters into pre-aggregation and post-aggregation filters
 *
 * @param filters - Array of filter expressions
 * @returns Object with preAgg and postAgg filter arrays
 */
export const separateFilters = (filters: any[]): { preAgg: any[]; postAgg: any[] } => {
    const preAggFilters: any[] = [];
    const postAggFilters: any[] = [];

    if (filters && filters.length > 0) {
        filters.forEach((filter: any) => {
            const checkForAggregation = (item: any): boolean => {
                if (Array.isArray(item)) {
                    if (item.length > 0 && typeof item[0] === 'string') {
                        const aggTypes = ['sum', 'avg', 'count', 'min', 'max', 'median', 'distinct', 'cum-sum', 'cum-count', 'stddev', 'aggregation'];
                        if (aggTypes.includes(item[0])) return true;
                    }
                    return item.some((subItem: any) => checkForAggregation(subItem));
                }
                return false;
            };

            if (checkForAggregation(filter)) {
                postAggFilters.push(filter);
            } else {
                preAggFilters.push(filter);
            }
        });
    }

    return { preAgg: preAggFilters, postAgg: postAggFilters };
};

/**
 * Build nested query for multiple stages
 *
 * @param stages - Array of summarization stages
 * @param options - Options for building the query
 * @param buildAggregations - Function to build aggregations from a stage
 * @param buildGroupBy - Function to build group-by from a stage
 * @returns Query object or null
 */
export const buildNestedQueryForStages = (
    stages: SummarizationStage[],
    options: NestedQueryOptions,
    buildAggregations: (stage: SummarizationStage, useFieldNameReference?: boolean) => AggregationExpression[] | null,
    buildGroupBy: (stage: SummarizationStage) => FieldRef[] | null,
    modelQuery?: any, // Optional: The model's dataset_query.query if source is a model card
    useFieldNameReference: boolean = false // Whether to use field name references for aggregated columns (for source-table approach)
): any => {
    if (!options) return null;

    const {
        sourceTable,
        databaseId,
        filters = [],
        preAggFilters = [],
        postAggFilters = [],
        rowLimit
    } = options;

    // Check if any aggregations reference other aggregations (e.g., ["aggregation", 0])
    // This indicates we're aggregating on top of a model that already has aggregations
    const hasAggregationReferences = (aggregations: AggregationExpression[] | null): boolean => {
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

    // If sourceTable is a model card (card__*) and we need to reference aggregations,
    // check if we should use source-query instead
    const isModelCard = typeof sourceTable === 'string' && sourceTable.startsWith('card__');
    let shouldUseSourceQuery = false;

    // Check the first stage's aggregations to see if they reference aggregations
    // BUT: If useFieldNameReference is true, we're using source-table approach, so skip this
    if (!useFieldNameReference && stages.length > 0 && isModelCard && modelQuery) {
        const firstStageAggs = buildAggregations(stages[0], false);
        if (hasAggregationReferences(firstStageAggs)) {
            shouldUseSourceQuery = true;
        }
    }

    // Start with base query
    let query: any;

    if (shouldUseSourceQuery && modelQuery) {
        // Use the model's query as source-query when aggregating on top of aggregations
        // Remove limit, order-by, and breakout from source query as they can interfere with outer aggregations
        // When doing a sum without group-by, we want all rows aggregated into one
        // Use deep copy to avoid mutating the original
        const cleanedSourceQuery = JSON.parse(JSON.stringify(modelQuery));
        if (cleanedSourceQuery.limit !== undefined) {
            delete cleanedSourceQuery.limit;
        }
        if (cleanedSourceQuery['order-by'] !== undefined) {
            delete cleanedSourceQuery['order-by'];
        }
        // When aggregating on top of an aggregated source query:
        // - If outer query has NO group-by, we want to sum all rows from source
        // - Keep breakout in source (returns multiple rows), outer aggregation will sum them
        // - Only remove limit and order-by as they interfere
        // Note: We keep breakout because removing it can cause Metabase to return empty results
        // The outer aggregation will properly sum all the source query's aggregated rows

        query = {
            'source-query': cleanedSourceQuery
        };
    } else {
        query = {
            'source-table': sourceTable
        };
    }

    // Apply pre-aggregation filters
    if (preAggFilters.length > 0) {
        if (preAggFilters.length === 1) {
            query.filter = preAggFilters[0];
        } else {
            query.filter = ["and", ...preAggFilters];
        }
    } else if (filters.length > 0) {
        // If no pre/post split, apply all filters as pre-aggregation
        if (filters.length === 1) {
            query.filter = filters[0];
        } else {
            query.filter = ["and", ...filters];
        }
    }

    // Build nested queries for each stage
    for (let i = 0; i < stages.length; i++) {
        const stage = stages[i];
        // Use field name reference only for first stage if useFieldNameReference is true
        const shouldUseFieldNameRef = useFieldNameReference && i === 0;
        const aggregations = buildAggregations(stage, shouldUseFieldNameRef);
        const groupBy = buildGroupBy(stage);

        if (aggregations && aggregations.length > 0) {
            let stageQuery: any;

            if (i === 0) {
                // First stage: preserve the source structure (either source-table or source-query)
                if (query['source-query']) {
                    stageQuery = {
                        'source-query': query['source-query']
                    };
                } else {
                    stageQuery = {
                        'source-table': query['source-table']
                    };
                }

                if (query.filter) {
                    stageQuery.filter = query.filter;
                }

                if (postAggFilters.length === 0 && rowLimit !== null && rowLimit !== undefined) {
                    stageQuery.limit = rowLimit;
                }
            } else {
                stageQuery = {
                    'source-query': query
                };
            }

            stageQuery.aggregation = aggregations;

            if (groupBy && groupBy.length > 0) {
                stageQuery.breakout = groupBy;
            }

            query = stageQuery;
        }
    }

    // Apply post-aggregation filters on the final query
    if (postAggFilters.length > 0) {
        if (postAggFilters.length === 1) {
            query.filter = postAggFilters[0];
        } else {
            query.filter = ["and", ...postAggFilters];
        }
    }

    // Apply limit
    if (rowLimit !== null && rowLimit !== undefined && postAggFilters.length === 0) {
        query.limit = rowLimit;
    }

    return {
        type: 'query',
        database: databaseId,
        query: query
    };
};

/**
 * Build a complete nested query (for use in DataSourceManager with all stages)
 *
 * @param stages - Array of summarization stages
 * @param options - Options for building the query
 * @param buildAggregations - Function to build aggregations from a stage
 * @param buildGroupBy - Function to build group-by from a stage
 * @returns Query object or null
 */
export const buildNestedQuery = (
    stages: SummarizationStage[],
    options: {
        sourceTable: string;
        databaseId: number;
        filters: any[];
        preAggFilters: any[];
        postAggFilters: any[];
        rowLimit?: number | null;
    },
    buildAggregations: (stage: SummarizationStage, useFieldNameReference?: boolean) => AggregationExpression[] | null,
    buildGroupBy: (stage: SummarizationStage) => FieldRef[] | null,
    modelQuery?: any // Optional: The model's dataset_query.query if source is a model card
): any => {
    const {
        sourceTable,
        databaseId,
        filters,
        preAggFilters,
        postAggFilters,
        rowLimit
    } = options;

    // Start with base query
    let query: any = {
        'source-table': sourceTable
    };

    // Apply pre-aggregation filters
    if (preAggFilters.length > 0) {
        if (preAggFilters.length === 1) {
            query.filter = preAggFilters[0];
        } else {
            query.filter = ["and", ...preAggFilters];
        }
    }

    // Check if we need to use source-query (when aggregating on top of aggregations)
    const isModelCard = typeof sourceTable === 'string' && sourceTable.startsWith('card__');
    let shouldUseSourceQuery = false;
    let useSourceTableApproach = false; // Alternative: use source-table with field name reference

    if (stages.length > 0 && isModelCard && modelQuery) {
        // Check for aggregation references WITHOUT using field name reference first
        const firstStageAggs = buildAggregations(stages[0], false);
        const hasAggregationRefs = (aggregations: AggregationExpression[] | null): boolean => {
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
        if (hasAggregationRefs(firstStageAggs)) {
            // Try source-table approach first (more reliable per researcher)
            // If that doesn't work, fall back to source-query
            const hasOuterGroupBy = stages.length > 0 && stages[0].groupByColumn !== null;
            if (!hasOuterGroupBy) {
                // For summing without grouping, try source-table with field name reference
                useSourceTableApproach = true;
            } else {
                shouldUseSourceQuery = true;
            }
        }
    }

    // Alternative approach: Use source-table and reference aggregated column by name
    // This is more reliable for nested aggregations according to research
    if (useSourceTableApproach && modelQuery) {
        // Keep using source-table: card__${id}
        // The aggregation will reference the column by name with base-type
        // Don't modify query structure - it's already set to source-table
        // When building aggregations, we'll use field name reference
        // Recursively call buildNestedQueryForStages with useFieldNameReference=true
        const buildAggregationsWithFieldName = (stage: SummarizationStage, useFieldNameRef?: boolean) => buildAggregations(stage, useFieldNameRef);
        const optionsForRecursion = { ...options, rowLimit: options.rowLimit ?? undefined };
        return buildNestedQueryForStages(stages, optionsForRecursion, buildAggregationsWithFieldName, buildGroupBy, modelQuery, true);
    }
    // If we should use source-query, update the initial query
    else if (shouldUseSourceQuery && modelQuery) {
        // For aggregating on top of aggregated columns from models:
        // Strategy: Use source-query but keep breakout so source returns multiple rows
        // The outer aggregation will sum all those rows into one
        // Use deep copy to avoid mutating the original
        const cleanedSourceQuery = JSON.parse(JSON.stringify(modelQuery));
        if (cleanedSourceQuery.limit !== undefined) {
            delete cleanedSourceQuery.limit;
        }
        if (cleanedSourceQuery['order-by'] !== undefined) {
            delete cleanedSourceQuery['order-by'];
        }
        // Keep breakout in source - it returns multiple aggregated rows
        // Outer aggregation will sum all those rows when there's no outer group-by

        query = {
            'source-query': cleanedSourceQuery
        };
        if (preAggFilters.length > 0 || filters.length > 0) {
            // Note: Filters on model queries might need special handling
            // For now, we'll apply them at the aggregation stage
        }
    }

    // Build nested queries for each stage
    for (let i = 0; i < stages.length; i++) {
        const stage = stages[i];
        const aggregations = buildAggregations(stage);
        const groupBy = buildGroupBy(stage);

        if (aggregations && aggregations.length > 0) {
            let stageQuery: any;

            if (i === 0) {
                // First stage: preserve the source structure
                if (query['source-query']) {
                    stageQuery = {
                        'source-query': query['source-query']
                    };
                } else {
                    stageQuery = {
                        'source-table': query['source-table']
                    };
                }

                // Copy filter if exists
                if (query.filter) {
                    stageQuery.filter = query.filter;
                }

                // Add limit only for first stage if no post-aggregation filters
                if (postAggFilters.length === 0 && rowLimit !== null && rowLimit !== undefined) {
                    stageQuery.limit = rowLimit;
                }
            } else {
                // Subsequent stages: wrap previous query in source-query
                stageQuery = {
                    'source-query': query
                };
            }

            // Add aggregation
            stageQuery.aggregation = aggregations;

            // Add breakout (group by) if exists
            if (groupBy && groupBy.length > 0) {
                stageQuery.breakout = groupBy;
            }

            // Update query to be used as source for next stage
            query = stageQuery;
        }
    }

    // Apply post-aggregation filters on the final query
    if (postAggFilters.length > 0) {
        if (postAggFilters.length === 1) {
            query.filter = postAggFilters[0];
        } else {
            query.filter = ["and", ...postAggFilters];
        }
    }

    // Apply limit
    if (rowLimit !== null && rowLimit !== undefined) {
        query.limit = rowLimit;
    }

    return {
        type: 'query',
        database: databaseId,
        query: query
    };
};

