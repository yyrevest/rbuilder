/**
 * Type definitions for DataSourceManager and related components
 * This file serves as the single source of truth for data structures used throughout the feature
 */

import { ToolbarStyleKey } from "../../../config/toolbarStyles";
import { MetabaseModel } from "../../../utils/metabase";

/**
 * Column data structure - represents data with columns and rows
 */
export interface ColumnData {
    columns: string[];
    rows: any[][];
}

/**
 * Rule interface - represents a single filter rule
 */
export interface Rule {
    id: string;
    title: string;
    selectedColumn: string | null;
    selectedOption: string | null;
    filterValue: string | null;
    filterValue2: string | null;
    expanded: boolean;
}

/**
 * Summarization function with optional column
 */
export interface SummarizationFunction {
    function: string;
    column: string | null;
}

/**
 * SummarizationStage interface - represents a single summarization stage
 */
export interface SummarizationStage {
    id: string;
    functions: SummarizationFunction[];
    groupByColumn: string | null;
    expanded: boolean;
}

/**
 * Tab configuration for TablePopup
 */
export interface TablePopupTab {
    id: string;
    label: string;
    content: React.ReactNode;
}

// Re-export for convenience - removed duplicate export

/**
 * Props for the main TablePopup component
 */
export interface TablePopupProps {
    isOpen: boolean;
    onClose: () => void;
    toolbarStyle: ToolbarStyleKey;
    onDataFiltered: (data: { columns: string[], rows: Record<string, any>[], groupByColumn?: string | null }) => void;
    validateData?: (data: { columns: string[], rows: any[][] }) => boolean;
    validateStages?: (stages: SummarizationStage[]) => boolean;
    title?: string;
    tabs?: TablePopupTab[];
    defaultTab?: string;
    hasTabs?: boolean; // If true, automatically creates tabs from content
}

/**
 * Props for the FilterRule component
 */
export interface FilterRuleProps {
    rule: Rule;
    modelMetadata: any;
    fullColumnData: ColumnData | null;
    openRuleColumnSelector: string | null;
    toolbarStyle: ToolbarStyleKey;
    onToggle: (ruleId: string) => void;
    onRemove: (ruleId: string) => void;
    onUpdate: (ruleId: string, field: keyof Rule, value: string | null) => void;
    onOpenColumnSelector: (ruleId: string) => void;
    onOpenOperatorSelector: (ruleId: string) => void;
    onOpenBooleanValueSelector: (ruleId: string) => void;
}

/**
 * Props for the SummarizationStage component
 */
export interface SummarizationStageProps {
    stage: SummarizationStage;
    stageIndex: number;
    totalStages: number;
    fullColumnData: ColumnData | null;
    isFunctionDropdownOpen: boolean;
    toolbarStyle: ToolbarStyleKey;
    openRuleColumnSelector: string | null;
    onToggle: (stageId: string) => void;
    onRemove: (stageId: string) => void;
    onUpdate: (stageId: string, updatedValues: Partial<SummarizationStage>) => void;
    onOpenFunctionDropdown: (stageId: string) => void;
    onCloseFunctionDropdown: () => void;
    onOpenGroupBySelector: (stageId: string) => void;
    onSelectFunctionForColumn: (stageId: string, func: string) => void;
    onOpenColumnSelector: () => void;
}

/**
 * Props for the ActionButtons component
 */
export interface ActionButtonsProps {
    showFilter?: boolean;
    showSummarize?: boolean;
    showJoinData?: boolean;
    showCustomColumn?: boolean;
    showSort?: boolean;
    showRowLimit?: boolean;
    onFilter: () => void;
    onSummarize: () => void;
    onJoinData?: () => void;
    onCustomColumn?: () => void;
    onSort?: () => void;
    onRowLimit: () => void;
}

/**
 * Props for the ColumnSelector component
 */
export interface ColumnSelectorProps {
    columns: string[];
    selectedColumns: Set<string>;
    isOpen: boolean;
    onToggle: () => void;
    onToggleColumn: (column: string) => void;
    onSelectAll: () => void;
    onDeselectAll: () => void;
    onSave: () => void;
}

/**
 * Props for the RowLimit component
 */
export interface RowLimitProps {
    rowLimit: number | null;
    setRowLimit: (value: number | null) => void;
    isRowLimitExpanded: boolean;
    setIsRowLimitExpanded: (value: boolean) => void;
    toolbarStyle: ToolbarStyleKey;
}

/**
 * Props for the DataTable component
 */
export interface DataTableProps {
    columns: string[];
    rows: any[][];
    maxRows?: number;
}

/**
 * Re-export commonly used types for convenience
 */
export type { MetabaseModel, ToolbarStyleKey };

