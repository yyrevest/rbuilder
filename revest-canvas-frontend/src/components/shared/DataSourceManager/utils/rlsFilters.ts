/**
 * Utility functions for handling RLS (Row Level Security) filters
 * These filters are automatically applied to queries based on hardcoded values
 * 
 * CONFIGURATION:
 * =============
 * Edit the RLS_FILTER_VALUES object below to set your RLS filter values.
 * 
 * Supported columns:
 * - RLS_STORE_ID
 * - RLS_REGION_ID
 * - RLS_COMPANY_ID
 * - RLS_LEGAL_ENTITY_ID
 * 
 * Values can be:
 * - Single value: "123" or 123
 * - Comma-separated list: "1,2,3" or "sdad,123123,sd"
 * 
 * These filters are automatically applied to all queries but hidden from the user interface.
 * At least one of the supported RLS columns must exist in the model.
 * 
 * Note: Values are automatically parsed as numbers if possible, otherwise used as strings.
 */

/**
 * List of supported RLS column names
 */
export const SUPPORTED_RLS_COLUMNS = [
    'RLS_STORE_ID',
    'RLS_REGION_ID',
    'RLS_COMPANY_ID',
    'RLS_LEGAL_ENTITY_ID'
] as const;

/**
 * RLS Filter Values Configuration
 * 
 * Edit these values to set your RLS filters.
 * Use comma-separated strings for multiple values (e.g., "1,2,3")
 * Use single values for one filter (e.g., "4" or "abc")
 */
const RLS_FILTER_VALUES: Record<string, string> = {
    'RLS_STORE_ID': '',           // Example: "1,2,3"
    'RLS_REGION_ID': '',          // Example: "sdad,123123,sd"
    'RLS_COMPANY_ID': '',         // Example: "456"
    'RLS_LEGAL_ENTITY_ID': '4'    // Example: "789,101" or "4"
};

/**
 * Get RLS filter values from hardcoded configuration
 * @returns Map of column name (e.g., "RLS_STORE_ID") to filter value (string, can contain commas)
 */
export const getRLSFilterValues = (): Map<string, string> => {
    const rlsFilters = new Map<string, string>();
    
    // Get all configured RLS filter values
    SUPPORTED_RLS_COLUMNS.forEach(columnName => {
        const value = RLS_FILTER_VALUES[columnName];
        if (value && value.trim() !== '') {
            rlsFilters.set(columnName, value.trim());
            if (process.env.NODE_ENV === 'development') {
                console.log(`[RLS Filter] Found ${columnName} = ${value}`);
            }
        }
    });
    
    if (process.env.NODE_ENV === 'development') {
        console.log(`[RLS Filter] Total RLS filters found: ${rlsFilters.size}`);
        rlsFilters.forEach((value, key) => {
            console.log(`[RLS Filter] ${key}: ${value}`);
        });
    }
    
    return rlsFilters;
};

/**
 * Parse a comma-separated string into an array of values
 * Attempts to parse numbers where possible, otherwise keeps as strings
 * @param value - Comma-separated string (e.g., "1,2,3" or "sdad,123123,sd")
 * @returns Array of parsed values (numbers or strings)
 */
const parseCommaSeparatedValues = (value: string): (string | number)[] => {
    return value
        .split(',')
        .map(item => item.trim())
        .filter(item => item.length > 0)
        .map(item => {
            // Try to parse as number
            const numValue = parseFloat(item);
            return isNaN(numValue) ? item : numValue;
        });
};

/**
 * Build RLS filter expressions for columns that exist in the model
 * Only checks for supported RLS columns (RLS_STORE_ID, RLS_REGION_ID, etc.)
 * Supports both single values and comma-separated lists
 * @param availableColumns - Array of column names available in the model
 * @param getColumnFieldRef - Function to get field reference for a column
 * @returns Array of filter expressions to be applied
 */
export const buildRLSFilters = (
    availableColumns: string[],
    getColumnFieldRef: (columnName: string) => any[] | null
): any[] => {
    const rlsFilters: any[] = [];
    const rlsFilterValues = getRLSFilterValues();
    
    if (process.env.NODE_ENV === 'development') {
        console.log('[RLS Filter] Available columns:', availableColumns);
        console.log('[RLS Filter] Checking for supported RLS columns:', SUPPORTED_RLS_COLUMNS);
    }
    
    // Check each supported RLS column that exists in the model
    SUPPORTED_RLS_COLUMNS.forEach(columnName => {
        if (availableColumns.includes(columnName)) {
            const filterValue = rlsFilterValues.get(columnName);
            if (filterValue !== undefined) {
                const fieldRef = getColumnFieldRef(columnName);
                if (fieldRef) {
                    if (process.env.NODE_ENV === 'development') {
                        console.log(`[RLS Filter] Building filter for ${columnName} with value: ${filterValue}`);
                    }
                    
                    // Check if value contains commas (list)
                    if (filterValue.includes(',')) {
                        // Parse comma-separated values
                        const values = parseCommaSeparatedValues(filterValue);
                        if (values.length > 0) {
                            // Create an "or" filter with multiple equality filters
                            // Format: ["or", ["=", fieldRef, value1], ["=", fieldRef, value2], ...]
                            const equalityFilters = values.map(value => ["=", fieldRef, value]);
                            if (equalityFilters.length === 1) {
                                rlsFilters.push(equalityFilters[0]);
                            } else {
                                rlsFilters.push(["or", ...equalityFilters]);
                            }
                            if (process.env.NODE_ENV === 'development') {
                                console.log(`[RLS Filter] Created OR filter with ${values.length} values:`, rlsFilters[rlsFilters.length - 1]);
                            }
                        }
                    } else {
                        // Single value - create equality filter
                        const numValue = parseFloat(filterValue);
                        const value = isNaN(numValue) ? filterValue : numValue;
                        rlsFilters.push(["=", fieldRef, value]);
                        if (process.env.NODE_ENV === 'development') {
                            console.log(`[RLS Filter] Created equality filter:`, rlsFilters[rlsFilters.length - 1]);
                        }
                    }
                } else {
                    if (process.env.NODE_ENV === 'development') {
                        console.warn(`[RLS Filter] Could not get field reference for ${columnName}`);
                    }
                }
            } else {
                if (process.env.NODE_ENV === 'development') {
                    console.log(`[RLS Filter] Column ${columnName} exists but no filter value found in env vars`);
                }
            }
        } else {
            if (process.env.NODE_ENV === 'development') {
                console.log(`[RLS Filter] Column ${columnName} not found in available columns`);
            }
        }
    });
    
    if (process.env.NODE_ENV === 'development') {
        console.log(`[RLS Filter] Total RLS filter expressions built: ${rlsFilters.length}`, rlsFilters);
    }
    
    return rlsFilters;
};

/**
 * Merge RLS filters with existing filters
 * @param existingFilters - Array of existing filter expressions
 * @param rlsFilters - Array of RLS filter expressions
 * @returns Combined filter array with "and" operator if multiple filters exist
 */
export const mergeFiltersWithRLS = (existingFilters: any[], rlsFilters: any[]): any[] => {
    if (rlsFilters.length === 0) {
        return existingFilters;
    }
    
    if (existingFilters.length === 0) {
        return rlsFilters;
    }
    
    // Combine all filters with "and"
    return [...existingFilters, ...rlsFilters];
};

/**
 * Check if at least one supported RLS column exists in the model
 * @param availableColumns - Array of column names available in the model
 * @returns True if at least one supported RLS column exists
 */
export const hasSupportedRLSColumn = (availableColumns: string[]): boolean => {
    return SUPPORTED_RLS_COLUMNS.some(columnName => availableColumns.includes(columnName));
};

/**
 * Add RLS filters to pre-aggregation filters
 * @param preAggFilters - Array of pre-aggregation filter expressions
 * @param availableColumns - Array of column names available in the model
 * @param getColumnFieldRef - Function to get field reference for a column
 * @returns Combined pre-aggregation filters with RLS filters
 */
export const addRLSToPreAggFilters = (
    preAggFilters: any[],
    availableColumns: string[],
    getColumnFieldRef: (columnName: string) => any[] | null
): any[] => {
    const rlsFilters = buildRLSFilters(availableColumns, getColumnFieldRef);
    const merged = mergeFiltersWithRLS(preAggFilters, rlsFilters);
    
    if (process.env.NODE_ENV === 'development') {
        console.log('[RLS Filter] Pre-aggregation filters before RLS:', preAggFilters);
        console.log('[RLS Filter] RLS filters to add:', rlsFilters);
        console.log('[RLS Filter] Merged filters:', merged);
    }
    
    return merged;
};

