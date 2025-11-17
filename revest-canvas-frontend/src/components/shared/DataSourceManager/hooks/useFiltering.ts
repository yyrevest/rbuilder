import { useCallback, useState } from "react";
import { Rule, SummarizationStage } from "../types";
import { buildFiltersFromRules as buildFiltersFromRulesUtil } from "../utils/metabaseQueryBuilder";

/**
 * Hook to manage filtering rules state and operations
 *
 * @param getColumnFieldRef - Function to get field reference for a column
 * @param getAggregationFieldRef - Function to get aggregation field reference (for aggregated columns)
 * @param modelMetadata - Model metadata for column type checks
 * @returns Object containing filtering state and handlers
 */
export const useFiltering = (
    getColumnFieldRef?: (columnName: string) => any[] | null,
    getAggregationFieldRef?: (columnName: string, stage?: any, allStages?: any[]) => any[] | null,
    modelMetadata?: any
) => {
    const [rules, setRules] = useState<Rule[]>([]);
    const [openRuleColumnSelector, setOpenRuleColumnSelector] = useState<string | null>(null);

    /**
     * Check if an option is a relative date option
     */
    const isRelativeDateOption = useCallback((option: string): boolean => {
        return option === 'Today' || option === 'Yesterday' || option === 'Previous week' ||
            option === 'Previous 7 days' || option === 'Previous 30 days' || option === 'Previous month' ||
            option === 'Previous 3 months' || option === 'Previous 12 months';
    }, []);

    /**
     * Check if an option requires a value
     */
    const requiresValue = useCallback((option: string): boolean => {
        return option !== 'Is empty' && option !== 'Not empty' && !isRelativeDateOption(option);
    }, [isRelativeDateOption]);

    /**
     * Check if an option requires a boolean value
     */
    const requiresBooleanValue = useCallback((option: string): boolean => {
        return option === 'Equal to' || option === 'Not equal to';
    }, []);

    /**
     * Check if an option requires a text value
     */
    const requiresTextValue = useCallback((option: string): boolean => {
        return option === 'Is' || option === 'Is not' || option === 'Contains' ||
            option === 'Does not contain' || option === 'Starts with' || option === 'Ends with';
    }, []);

    /**
     * Check if an option requires a date value
     */
    const requiresDateValue = useCallback((option: string): boolean => {
        return option === 'On' || option === 'Before' || option === 'After' || option === 'Between';
    }, []);

    /**
     * Check if an option requires two values (e.g., Between)
     */
    const requiresTwoValues = useCallback((option: string): boolean => {
        return option === 'Between';
    }, []);

    /**
     * Add a new filter rule
     */
    const addRule = useCallback(() => {
        setRules(prevRules => [
            ...prevRules,
            {
                id: Date.now().toString(),
                title: `Rule ${prevRules.length + 1}`,
                selectedColumn: null,
                selectedOption: null,
                filterValue: null,
                filterValue2: null,
                expanded: true,
            }
        ]);
    }, []);

    /**
     * Remove a filter rule
     */
    const removeRule = useCallback((ruleId: string) => {
        setRules(prevRules => prevRules.filter(rule => rule.id !== ruleId));
    }, []);

    /**
     * Toggle the expanded state of a rule
     */
    const toggleRule = useCallback((ruleId: string) => {
        setRules(prevRules => prevRules.map(rule =>
            rule.id === ruleId ? { ...rule, expanded: !rule.expanded } : rule
        ));
    }, []);

    /**
     * Update a specific field of a rule
     */
    const updateRule = useCallback((ruleId: string, field: keyof Rule, value: string | null) => {
        setRules(prevRules => prevRules.map(rule => {
            if (rule.id === ruleId) {
                const updated = { ...rule, [field]: value };
                // Reset selectedOption and filter values when column changes
                if (field === 'selectedColumn') {
                    updated.selectedOption = null;
                    updated.filterValue = null;
                    updated.filterValue2 = null;
                }
                // Reset filter values when option changes (unless it's Empty/Not empty)
                if (field === 'selectedOption') {
                    if (value === 'Is empty' || value === 'Not empty' || isRelativeDateOption(value || '')) {
                        updated.filterValue = null;
                        updated.filterValue2 = null;
                    } else if (value !== 'Between') {
                        updated.filterValue2 = null;
                    }
                }
                return updated;
            }
            return rule;
        }));
    }, [isRelativeDateOption]);

    /**
     * Build filter expressions from rules for Metabase query
     */
    const buildFiltersFromRules = useCallback((stagesToUse?: SummarizationStage[]): any[] => {
        if (!getColumnFieldRef) return [];

        return buildFiltersFromRulesUtil(
            rules,
            getColumnFieldRef,
            getAggregationFieldRef,
            modelMetadata,
            stagesToUse
        );
    }, [rules, getColumnFieldRef, getAggregationFieldRef, modelMetadata]);

    /**
     * Reset all rules
     */
    const resetRules = useCallback(() => {
        setRules([]);
        setOpenRuleColumnSelector(null);
    }, []);

    /**
     * Check if a rule is complete (has all required fields)
     */
    const isRuleComplete = useCallback((rule: Rule): boolean => {
        if (!rule.selectedColumn || !rule.selectedOption) return false;

        const option = rule.selectedOption;
        const needsValue = requiresValue(option);
        const needsTwoValues = requiresTwoValues(option);

        if (!needsValue) return true; // Empty/Not empty or relative dates
        if (needsTwoValues) {
            return !!(rule.filterValue && rule.filterValue2);
        }
        return !!rule.filterValue;
    }, [requiresValue, requiresTwoValues]);

    /**
     * Get all complete rules
     */
    const getCompleteRules = useCallback((): Rule[] => {
        return rules.filter(rule => isRuleComplete(rule));
    }, [rules, isRuleComplete]);

    return {
        // State
        rules,
        openRuleColumnSelector,

        // Setters
        setRules,
        setOpenRuleColumnSelector,

        // Rule management
        addRule,
        removeRule,
        updateRule,
        toggleRule,
        resetRules,

        // Query building
        buildFiltersFromRules,

        // Utility functions
        isRelativeDateOption,
        requiresValue,
        requiresBooleanValue,
        requiresTextValue,
        requiresDateValue,
        requiresTwoValues,
        isRuleComplete,
        getCompleteRules,
    };
};

