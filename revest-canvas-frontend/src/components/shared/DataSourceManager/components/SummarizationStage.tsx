"use client";

import React from "react";
import { FiCheck, FiChevronDown, FiChevronUp, FiGrid, FiPlus, FiSearch, FiTrash2, FiX } from "react-icons/fi";
import { getToolbarStyle } from "../../../../config/toolbarStyles";
import { SummarizationStageProps } from "../types";

const functionRequiresColumn = (funcName: string): boolean => {
    return funcName.includes(' of ...') && funcName !== 'Count of rows' && funcName !== 'Cumulative count of rows';
};

export const SummarizationStage: React.FC<SummarizationStageProps> = ({
    stage,
    stageIndex,
    totalStages,
    fullColumnData,
    isFunctionDropdownOpen,
    toolbarStyle,
    openRuleColumnSelector,
    onToggle,
    onRemove,
    onUpdate,
    onOpenFunctionDropdown,
    onCloseFunctionDropdown,
    onOpenGroupBySelector,
    onSelectFunctionForColumn,
    onOpenColumnSelector
}) => {
    const canRemove = stageIndex === totalStages - 1;

    const handleFunctionToggle = (func: string) => {
        const isSelected = stage.functions.some(f => f.function === func);

        if (isSelected) {
            // Remove if already selected
            const newFunctions = stage.functions.filter(f => f.function !== func);
            onUpdate(stage.id, { functions: newFunctions });
            // Clear group by if no functions remain
            if (newFunctions.length === 0) {
                onUpdate(stage.id, { groupByColumn: null });
            }
        } else {
            // Add if not selected
            if (functionRequiresColumn(func)) {
                // For functions that need a column, open column selector
                onSelectFunctionForColumn(stage.id, func);
                onCloseFunctionDropdown();
                onOpenColumnSelector();
            } else {
                // For functions that don't need a column (like Count of rows)
                // Check if already exists
                const exists = stage.functions.some(f => f.function === func);
                if (!exists) {
                    const newFunctions = [...stage.functions, { function: func, column: null }];
                    onUpdate(stage.id, { functions: newFunctions });
                }
            }
        }
    };

    const removeFunction = (index: number) => {
        const newFunctions = stage.functions.filter((_, i) => i !== index);
        onUpdate(stage.id, { functions: newFunctions });
        // Clear group by if no functions remain
        if (newFunctions.length === 0) {
            onUpdate(stage.id, { groupByColumn: null });
        }
    };

    return (
        <div style={{
            marginTop: '1.5rem',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            borderRadius: '8px',
            backgroundColor: 'rgba(0, 0, 0, 0.1)',
            overflow: 'hidden',
            transition: 'all 0.2s ease'
        }}>
            {/* Summarize Header */}
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    cursor: 'pointer',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    transition: 'background-color 0.2s ease'
                }}
                onClick={() => onToggle(stage.id)}
                onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
                    {stage.expanded ? (
                        <FiChevronUp size={16} style={{ color: 'rgba(255, 255, 255, 0.7)' }} />
                    ) : (
                        <FiChevronDown size={16} style={{ color: 'rgba(255, 255, 255, 0.7)' }} />
                    )}
                    <span style={{
                        color: 'rgba(34, 197, 94, 0.9)',
                        fontSize: '0.9rem',
                        fontWeight: 500
                    }}>
                        Summarize {stageIndex > 0 ? `(Stage ${stageIndex + 1})` : ''}
                    </span>
                </div>
                <button
                    onClick={async (e) => {
                        e.stopPropagation();
                        await onRemove(stage.id);
                    }}
                    disabled={!canRemove}
                    title={canRemove ? "Remove this stage" : "Remove stages in order from the end"}
                    style={{
                        padding: '4px 8px',
                        background: canRemove
                            ? 'rgba(239, 68, 68, 0.2)'
                            : 'rgba(239, 68, 68, 0.1)',
                        border: `1px solid ${canRemove
                            ? 'rgba(239, 68, 68, 0.3)'
                            : 'rgba(239, 68, 68, 0.15)'}`,
                        borderRadius: '4px',
                        color: canRemove
                            ? 'rgba(255, 255, 255, 0.9)'
                            : 'rgba(255, 255, 255, 0.4)',
                        cursor: canRemove ? 'pointer' : 'not-allowed',
                        display: 'flex',
                        alignItems: 'center',
                        transition: 'all 0.2s ease',
                        opacity: canRemove ? 1 : 0.5
                    }}
                    onMouseEnter={(e) => {
                        if (canRemove) {
                            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.3)';
                        }
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.background = canRemove
                            ? 'rgba(239, 68, 68, 0.2)'
                            : 'rgba(239, 68, 68, 0.1)';
                    }}
                >
                    <FiTrash2 size={14} />
                </button>
            </div>

            {/* Summarize Content */}
            {stage.expanded && (
                <div style={{ padding: '16px', borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
                    {/* Function/Metric Selector */}
                    <div style={{ marginBottom: '16px' }}>
                        <label style={{
                            display: 'block',
                            color: 'rgba(255, 255, 255, 0.8)',
                            fontSize: '0.875rem',
                            marginBottom: '8px'
                        }}>
                            Pick a function or metric
                        </label>

                        {/* Selected Functions Display */}
                        <div style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '8px',
                            marginBottom: '8px',
                            padding: '12px',
                            background: 'rgba(34, 197, 94, 0.15)',
                            border: '1px solid rgba(34, 197, 94, 0.3)',
                            borderRadius: '8px',
                            minHeight: '44px',
                            alignItems: 'center'
                        }}>
                            {stage.functions.map((funcObj, index) => {
                                const func = funcObj.function;
                                const column = funcObj.column;
                                const displayText = column
                                    ? `${func.replace(' of ...', '')} of ${column}`
                                    : func;
                                return (
                                    <div
                                        key={index}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            padding: '6px 10px',
                                            background: 'rgba(34, 197, 94, 0.3)',
                                            border: '1px solid rgba(34, 197, 94, 0.5)',
                                            borderRadius: '6px',
                                            color: 'rgba(255, 255, 255, 0.95)',
                                            fontSize: '0.875rem',
                                            fontWeight: 500
                                        }}
                                    >
                                        <span
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                // If function needs a column, allow changing it
                                                if (functionRequiresColumn(func)) {
                                                    onSelectFunctionForColumn(stage.id, func);
                                                    onOpenColumnSelector();
                                                }
                                            }}
                                            style={{
                                                cursor: functionRequiresColumn(func) ? 'pointer' : 'default',
                                                flex: 1
                                            }}
                                        >
                                            {displayText}
                                        </span>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                removeFunction(index);
                                            }}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                background: 'transparent',
                                                border: 'none',
                                                color: 'rgba(255, 255, 255, 0.9)',
                                                cursor: 'pointer',
                                                padding: '2px',
                                                borderRadius: '4px',
                                                transition: 'background 0.2s'
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.background = 'transparent';
                                            }}
                                        >
                                            <FiX size={14} />
                                        </button>
                                    </div>
                                );
                            })}
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenFunctionDropdown(stage.id);
                                }}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    width: '32px',
                                    height: '32px',
                                    padding: '0',
                                    background: 'rgba(34, 197, 94, 0.3)',
                                    border: '1px solid rgba(34, 197, 94, 0.5)',
                                    borderRadius: '6px',
                                    color: 'rgba(255, 255, 255, 0.9)',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.background = 'rgba(34, 197, 94, 0.4)';
                                    e.currentTarget.style.borderColor = 'rgba(34, 197, 94, 0.6)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = 'rgba(34, 197, 94, 0.3)';
                                    e.currentTarget.style.borderColor = 'rgba(34, 197, 94, 0.5)';
                                }}
                            >
                                <FiPlus size={16} />
                            </button>
                        </div>
                    </div>

                    {/* Function/Metric Dropdown Modal */}
                    {isFunctionDropdownOpen && (
                        <>
                            {/* Backdrop */}
                            <div
                                onClick={onCloseFunctionDropdown}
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
                                        Pick a function or metric
                                    </h3>
                                    <button
                                        onClick={onCloseFunctionDropdown}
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

                                {/* Basic Functions Section */}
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
                                            cursor: 'pointer',
                                            borderRadius: '4px'
                                        }}>
                                            <span style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.8)' }}>Basic functions</span>
                                            <FiGrid size={14} style={{ color: 'rgba(255, 255, 255, 0.6)' }} />
                                            <FiChevronUp size={14} style={{ color: 'rgba(255, 255, 255, 0.6)' }} />
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                            {[
                                                'Count of rows',
                                                'Sum of ...',
                                                'Average of ...',
                                                'Median of ...',
                                                'Number of distinct values of ...',
                                                'Cumulative sum of ...',
                                                'Cumulative count of rows',
                                                'Standard deviation of ...',
                                                'Minimum of ...',
                                                'Maximum of ...'
                                            ].map((func) => {
                                                const isSelected = stage.functions.some(f => f.function === func);
                                                return (
                                                    <button
                                                        key={func}
                                                        onClick={() => handleFunctionToggle(func)}
                                                        style={{
                                                            padding: '10px 12px',
                                                            background: isSelected ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                                                            border: `1px solid ${isSelected ? 'rgba(255, 255, 255, 0.3)' : getToolbarStyle(toolbarStyle).borderColor}`,
                                                            borderRadius: '6px',
                                                            color: isSelected ? getToolbarStyle(toolbarStyle).textColor : 'rgba(255, 255, 255, 0.7)',
                                                            cursor: 'pointer',
                                                            fontSize: '0.875rem',
                                                            textAlign: 'left',
                                                            transition: 'all 0.2s ease',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'space-between'
                                                        }}
                                                        onMouseEnter={(e) => {
                                                            if (!isSelected) {
                                                                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                                                            }
                                                        }}
                                                        onMouseLeave={(e) => {
                                                            if (!isSelected) {
                                                                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                                                            }
                                                        }}
                                                    >
                                                        <span>{func}</span>
                                                        {isSelected && <FiCheck size={16} style={{ color: 'rgba(34, 197, 94, 0.9)' }} />}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Custom Expression Section (Collapsed) */}
                                    <div>
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            padding: '8px',
                                            cursor: 'pointer',
                                            borderRadius: '4px'
                                        }}>
                                            <span style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.8)' }}>Σ Custom Expression</span>
                                            <FiChevronDown size={14} style={{ color: 'rgba(255, 255, 255, 0.6)' }} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    {/* Group By Column Selector - Always available when summarize functions are selected (optional) */}
                    {stage.functions.length > 0 && (
                        <div>
                            <label style={{
                                display: 'block',
                                color: 'rgba(255, 255, 255, 0.8)',
                                fontSize: '0.875rem',
                                marginBottom: '8px'
                            }}>
                                by Pick a column to group by
                            </label>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (!fullColumnData) return;
                                    onOpenGroupBySelector(stage.id);
                                }}
                                style={{
                                    width: '100%',
                                    padding: '10px 12px',
                                    background: 'rgba(255,255,255,0.1)',
                                    border: `1px solid ${getToolbarStyle(toolbarStyle).borderColor}`,
                                    borderRadius: '6px',
                                    color: stage.groupByColumn ? getToolbarStyle(toolbarStyle).textColor : 'rgba(255, 255, 255, 0.5)',
                                    textAlign: 'left',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    cursor: 'pointer',
                                    fontSize: '0.9rem',
                                }}
                            >
                                <span>{stage.groupByColumn || "Pick a column to group by..."}</span>
                                <FiChevronDown style={{
                                    transform: openRuleColumnSelector === `summarize-groupby-${stage.id}` ? 'rotate(180deg)' : 'rotate(0)',
                                    transition: 'transform 0.2s'
                                }} />
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

