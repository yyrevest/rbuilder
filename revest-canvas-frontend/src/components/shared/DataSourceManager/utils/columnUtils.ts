/**
 * Utility functions for working with column metadata and types
 */

/**
 * Gets the base type of a column based on its name and metadata
 * @param columnName - The name of the column
 * @param modelMetadata - The metadata object containing column information
 * @returns The base type of the column (e.g., 'Float', 'Boolean', 'Text'), or null if not found
 */
export const getColumnType = (columnName: string, modelMetadata: any): string | null => {
    // Check if this is an aggregated column (created from summarize)
    // Aggregated columns follow patterns like "Sum of ...", "Count", "Average of ...", etc.
    if (columnName === 'Count' ||
        columnName.startsWith('Sum of ') ||
        columnName.startsWith('Average of ') ||
        columnName.startsWith('Median of ') ||
        columnName.startsWith('Number of distinct values of ') ||
        columnName.startsWith('Cumulative sum of ') ||
        columnName === 'Cumulative count of rows' ||
        columnName.startsWith('Standard deviation of ') ||
        columnName.startsWith('Minimum of ') ||
        columnName.startsWith('Maximum of ')) {
        // All aggregated columns are numeric
        return 'Float';
    }

    // For groupBy columns, check original metadata
    if (!modelMetadata?.result_metadata) return null;
    const column = modelMetadata.result_metadata.find((col: any) =>
        (col['display-name'] || col.display_name) === columnName
    );
    return column?.base_type || column?.['base-type'] || null;
};

/**
 * Gets the available filter options for a column based on its type
 * @param columnName - The name of the column
 * @param modelMetadata - The metadata object containing column information
 * @returns Array of available filter operator options for the column
 */
export const getColumnOptions = (columnName: string, modelMetadata: any): string[] => {
    const columnType = getColumnType(columnName, modelMetadata);
    if (columnType?.includes('Boolean') || columnType?.includes('bool')) {
        return ['Equal to', 'Not equal to', 'Is empty', 'Not empty'];
    }
    if (columnType?.includes('Integer') || columnType?.includes('int') ||
        columnType?.includes('BigInteger') || columnType?.includes('Float') ||
        columnType?.includes('float') || columnType?.includes('Decimal') ||
        columnType?.includes('Number') || columnType?.includes('number')) {
        return ['Equal to', 'Not equal to', 'Greater than', 'Less than', 'Between', 'Greater than or equal to', 'Less than or equal to', 'Is empty', 'Not empty'];
    }
    if (columnType?.includes('Text') || columnType?.includes('String') || columnType?.includes('VARCHAR') ||
        columnType?.includes('CHAR') || columnType?.includes('text') || columnType?.includes('string')) {
        return ['Is', 'Is not', 'Contains', 'Does not contain', 'Starts with', 'Ends with', 'Is empty', 'Not empty'];
    }
    if (columnType?.includes('Date') || columnType?.includes('DateTime') || columnType?.includes('Time') ||
        columnType?.includes('Timestamp') || columnType?.includes('date') || columnType?.includes('datetime')) {
        return ['On', 'Before', 'After', 'Between', 'Today', 'Yesterday', 'Previous week', 'Previous 7 days', 'Previous 30 days', 'Previous month', 'Previous 3 months', 'Previous 12 months', 'Is empty', 'Not empty'];
    }
    return [];
};

/**
 * Checks if a column is of Boolean type
 * @param columnName - The name of the column
 * @param modelMetadata - The metadata object containing column information
 * @returns True if the column is a Boolean type, false otherwise
 */
export const isBooleanColumn = (columnName: string, modelMetadata: any): boolean => {
    const columnType = getColumnType(columnName, modelMetadata);
    return columnType?.includes('Boolean') || columnType?.includes('bool') || false;
};

/**
 * Checks if a column is of Date/DateTime type
 * @param columnName - The name of the column
 * @param modelMetadata - The metadata object containing column information
 * @returns True if the column is a Date/DateTime type, false otherwise
 */
export const isDateColumn = (columnName: string, modelMetadata: any): boolean => {
    const columnType = getColumnType(columnName, modelMetadata);
    return columnType?.includes('Date') || columnType?.includes('DateTime') ||
        columnType?.includes('Time') || columnType?.includes('Timestamp') ||
        columnType?.includes('date') || columnType?.includes('datetime') || false;
};

/**
 * Checks if a column is of numeric type (Integer, Float, Decimal, etc.)
 * @param columnName - The name of the column
 * @param modelMetadata - The metadata object containing column information
 * @returns True if the column is a numeric type, false otherwise
 */
export const isNumericColumn = (columnName: string, modelMetadata: any): boolean => {
    // Check if it's an aggregated column first (all aggregated columns are numeric)
    if (columnName === 'Count' ||
        columnName.startsWith('Sum of ') ||
        columnName.startsWith('Average of ') ||
        columnName.startsWith('Median of ') ||
        columnName.startsWith('Number of distinct values of ') ||
        columnName.startsWith('Cumulative sum of ') ||
        columnName === 'Cumulative count of rows' ||
        columnName.startsWith('Standard deviation of ') ||
        columnName.startsWith('Minimum of ') ||
        columnName.startsWith('Maximum of ')) {
        return true;
    }

    const columnType = getColumnType(columnName, modelMetadata);
    return columnType?.includes('Integer') || columnType?.includes('int') ||
        columnType?.includes('BigInteger') || columnType?.includes('Float') ||
        columnType?.includes('float') || columnType?.includes('Decimal') ||
        columnType?.includes('Number') || columnType?.includes('number') ||
        columnType?.includes('Numeric') || columnType?.includes('numeric') || false;
};

/**
 * Filters out columns that start with "RLS_" for display purposes
 * These columns should be hidden from the user but kept in the state
 * @param columns - Array of column names
 * @returns Array of column names without RLS_ prefixed columns
 */
export const filterDisplayColumns = (columns: string[]): string[] => {
    return columns.filter(column => !column.startsWith('RLS_'));
};

/**
 * Gets the indices of columns that should be displayed (excluding RLS_ columns)
 * @param columns - Array of all column names
 * @returns Array of indices for columns that should be displayed
 */
export const getDisplayColumnIndices = (columns: string[]): number[] => {
    return columns
        .map((col, index) => ({ col, index }))
        .filter(({ col }) => !col.startsWith('RLS_'))
        .map(({ index }) => index);
};

