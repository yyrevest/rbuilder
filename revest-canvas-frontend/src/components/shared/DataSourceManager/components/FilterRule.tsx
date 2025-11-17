"use client";

import React from "react";
import { FiChevronDown, FiChevronUp, FiTrash2 } from "react-icons/fi";
import { getToolbarStyle } from "../../../../config/toolbarStyles";
import { FilterRuleProps } from "../types";
import { getColumnOptions, getColumnType, isDateColumn } from "../utils/columnUtils";

const requiresValue = (option: string): boolean => {
    return option !== 'Is empty' && option !== 'Not empty' && !isRelativeDateOption(option);
};

const requiresBooleanValue = (option: string): boolean => {
    return option === 'Equal to' || option === 'Not equal to';
};

const requiresTextValue = (option: string): boolean => {
    return option === 'Is' || option === 'Is not' || option === 'Contains' ||
        option === 'Does not contain' || option === 'Starts with' || option === 'Ends with';
};

const requiresDateValue = (option: string): boolean => {
    return option === 'On' || option === 'Before' || option === 'After' || option === 'Between';
};

const requiresTwoValues = (option: string): boolean => {
    return option === 'Between';
};

const isRelativeDateOption = (option: string): boolean => {
    return ['Today', 'Yesterday', 'Previous week', 'Previous 7 days', 'Previous 30 days', 'Previous month', 'Previous 3 months', 'Previous 12 months'].includes(option);
};

export const FilterRule: React.FC<FilterRuleProps> = ({
    rule,
    modelMetadata,
    fullColumnData,
    openRuleColumnSelector,
    toolbarStyle,
    onToggle,
    onRemove,
    onUpdate,
    onOpenColumnSelector,
    onOpenOperatorSelector,
    onOpenBooleanValueSelector
}) => {
    const columnType = rule.selectedColumn ? getColumnType(rule.selectedColumn, modelMetadata) : null;
    const isBoolean = columnType?.includes('Boolean') || columnType?.includes('bool');
    const isText = columnType?.includes('Text') || columnType?.includes('String') ||
        columnType?.includes('VARCHAR') || columnType?.includes('CHAR') ||
        columnType?.includes('text') || columnType?.includes('string');
    const isDate = rule.selectedColumn ? isDateColumn(rule.selectedColumn, modelMetadata) : false;
    const columnOptions = rule.selectedColumn ? getColumnOptions(rule.selectedColumn, modelMetadata) : [];

    return (
        <div
            style={{
                border: '1px solid rgba(255, 255, 255, 0.15)',
                borderRadius: '8px',
                backgroundColor: 'rgba(0, 0, 0, 0.1)',
                overflow: 'hidden',
                transition: 'all 0.2s ease'
            }}
        >
            {/* Rule Header */}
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
                onClick={() => onToggle(rule.id)}
                onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
                    {rule.expanded ? (
                        <FiChevronUp size={16} style={{ color: 'rgba(255, 255, 255, 0.7)' }} />
                    ) : (
                        <FiChevronDown size={16} style={{ color: 'rgba(255, 255, 255, 0.7)' }} />
                    )}
                    <input
                        type="text"
                        value={rule.title}
                        onChange={(e) => onUpdate(rule.id, 'title', e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        placeholder="Rule title..."
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'rgba(255, 255, 255, 0.95)',
                            fontSize: '0.9rem',
                            fontWeight: 500,
                            flex: 1,
                            outline: 'none'
                        }}
                    />
                </div>
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onRemove(rule.id);
                    }}
                    style={{
                        padding: '4px 8px',
                        background: 'rgba(239, 68, 68, 0.2)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        borderRadius: '4px',
                        color: 'rgba(255, 255, 255, 0.9)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(239, 68, 68, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
                    }}
                >
                    <FiTrash2 size={14} />
                </button>
            </div>

            {/* Rule Content (Collapsible) */}
            {rule.expanded && (
                <div style={{ padding: '16px', borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
                    {/* Column Selector Button */}
                    <div style={{ marginBottom: '16px' }}>
                        <label style={{
                            display: 'block',
                            color: 'rgba(255, 255, 255, 0.8)',
                            fontSize: '0.875rem',
                            marginBottom: '8px'
                        }}>
                            Select Column
                        </label>
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onOpenColumnSelector(rule.id);
                            }}
                            style={{
                                width: '100%',
                                padding: '10px 12px',
                                background: 'rgba(255,255,255,0.1)',
                                border: `1px solid ${getToolbarStyle(toolbarStyle).borderColor}`,
                                borderRadius: '6px',
                                color: rule.selectedColumn ? getToolbarStyle(toolbarStyle).textColor : 'rgba(255, 255, 255, 0.5)',
                                textAlign: 'left',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                cursor: 'pointer',
                                fontSize: '0.9rem',
                            }}
                        >
                            <span>{rule.selectedColumn || "Select a column..."}</span>
                            <FiChevronDown style={{
                                transform: openRuleColumnSelector === rule.id ? 'rotate(180deg)' : 'rotate(0)',
                                transition: 'transform 0.2s'
                            }} />
                        </button>
                    </div>

                    {/* Options based on column type */}
                    {rule.selectedColumn && (() => {
                        const isNumeric = columnType?.includes('Integer') || columnType?.includes('int') ||
                            columnType?.includes('BigInteger') || columnType?.includes('Float') ||
                            columnType?.includes('float') || columnType?.includes('Decimal') ||
                            columnType?.includes('Number') || columnType?.includes('number');

                        if (isBoolean || isNumeric || isText || isDate) {
                            return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    {/* Operator Dropdown */}
                                    <div>
                                        <label style={{
                                            display: 'block',
                                            color: 'rgba(255, 255, 255, 0.7)',
                                            fontSize: '0.75rem',
                                            marginBottom: '6px'
                                        }}>
                                            Operator
                                        </label>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onOpenOperatorSelector(rule.id);
                                            }}
                                            style={{
                                                width: '100%',
                                                padding: '10px 12px',
                                                background: 'rgba(255,255,255,0.1)',
                                                border: `1px solid ${getToolbarStyle(toolbarStyle).borderColor}`,
                                                borderRadius: '6px',
                                                color: rule.selectedOption ? getToolbarStyle(toolbarStyle).textColor : 'rgba(255, 255, 255, 0.5)',
                                                textAlign: 'left',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                cursor: 'pointer',
                                                fontSize: '0.9rem',
                                            }}
                                        >
                                            <span>{rule.selectedOption || "Select operator..."}</span>
                                            <FiChevronDown style={{
                                                transform: openRuleColumnSelector === `${rule.id}-operator` ? 'rotate(180deg)' : 'rotate(0)',
                                                transition: 'transform 0.2s'
                                            }} />
                                        </button>
                                    </div>

                                    {/* Value Input(s) */}
                                    {rule.selectedOption && requiresValue(rule.selectedOption) && (() => {
                                        const needsBooleanValue = requiresBooleanValue(rule.selectedOption) && isBoolean;
                                        const needsTextValue = requiresTextValue(rule.selectedOption) && isText;
                                        const needsDateValue = requiresDateValue(rule.selectedOption) && isDate;

                                        if (needsBooleanValue) {
                                            // Boolean dropdown for boolean columns
                                            return (
                                                <div>
                                                    <label style={{
                                                        display: 'block',
                                                        color: 'rgba(255, 255, 255, 0.7)',
                                                        fontSize: '0.75rem',
                                                        marginBottom: '6px'
                                                    }}>
                                                        Value
                                                    </label>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onOpenBooleanValueSelector(rule.id);
                                                        }}
                                                        style={{
                                                            width: '100%',
                                                            padding: '10px 12px',
                                                            background: 'rgba(255,255,255,0.1)',
                                                            border: `1px solid ${getToolbarStyle(toolbarStyle).borderColor}`,
                                                            borderRadius: '6px',
                                                            color: rule.filterValue ? getToolbarStyle(toolbarStyle).textColor : 'rgba(255, 255, 255, 0.5)',
                                                            textAlign: 'left',
                                                            display: 'flex',
                                                            justifyContent: 'space-between',
                                                            alignItems: 'center',
                                                            cursor: 'pointer',
                                                            fontSize: '0.9rem',
                                                        }}
                                                    >
                                                        <span>{rule.filterValue === 'true' ? 'True' : rule.filterValue === 'false' ? 'False' : 'Select value...'}</span>
                                                        <FiChevronDown style={{
                                                            transform: openRuleColumnSelector === `${rule.id}-bool-value` ? 'rotate(180deg)' : 'rotate(0)',
                                                            transition: 'transform 0.2s'
                                                        }} />
                                                    </button>
                                                </div>
                                            );
                                        } else if (needsTextValue) {
                                            // Text input for text columns
                                            return (
                                                <div>
                                                    <label style={{
                                                        display: 'block',
                                                        color: 'rgba(255, 255, 255, 0.7)',
                                                        fontSize: '0.75rem',
                                                        marginBottom: '6px'
                                                    }}>
                                                        Value
                                                    </label>
                                                    <input
                                                        type="text"
                                                        placeholder="Enter text"
                                                        value={rule.filterValue || ''}
                                                        onChange={(e) => onUpdate(rule.id, 'filterValue', e.target.value)}
                                                        onClick={(e) => e.stopPropagation()}
                                                        style={{
                                                            width: '100%',
                                                            padding: '10px 12px',
                                                            background: 'rgba(255,255,255,0.1)',
                                                            border: `1px solid ${getToolbarStyle(toolbarStyle).borderColor}`,
                                                            borderRadius: '6px',
                                                            color: getToolbarStyle(toolbarStyle).textColor,
                                                            fontSize: '0.9rem',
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
                                            );
                                        } else if (needsDateValue) {
                                            // Date input for date columns
                                            return (
                                                <div>
                                                    <label style={{
                                                        display: 'block',
                                                        color: 'rgba(255, 255, 255, 0.7)',
                                                        fontSize: '0.75rem',
                                                        marginBottom: '6px'
                                                    }}>
                                                        {requiresTwoValues(rule.selectedOption) ? 'From' : 'Date'}
                                                    </label>
                                                    <input
                                                        type="date"
                                                        placeholder="YYYY-MM-DD"
                                                        value={rule.filterValue || ''}
                                                        onChange={(e) => onUpdate(rule.id, 'filterValue', e.target.value)}
                                                        onClick={(e) => e.stopPropagation()}
                                                        style={{
                                                            width: '100%',
                                                            padding: '10px 12px',
                                                            background: 'rgba(255,255,255,0.1)',
                                                            border: `1px solid ${getToolbarStyle(toolbarStyle).borderColor}`,
                                                            borderRadius: '6px',
                                                            color: getToolbarStyle(toolbarStyle).textColor,
                                                            fontSize: '0.9rem',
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
                                            );
                                        } else {
                                            // Number input for numeric columns
                                            return (
                                                <div>
                                                    <label style={{
                                                        display: 'block',
                                                        color: 'rgba(255, 255, 255, 0.7)',
                                                        fontSize: '0.75rem',
                                                        marginBottom: '6px'
                                                    }}>
                                                        {requiresTwoValues(rule.selectedOption) ? 'From' : 'Value'}
                                                    </label>
                                                    <input
                                                        type="number"
                                                        step="any"
                                                        placeholder="Enter a number"
                                                        value={rule.filterValue || ''}
                                                        onChange={(e) => onUpdate(rule.id, 'filterValue', e.target.value)}
                                                        onClick={(e) => e.stopPropagation()}
                                                        style={{
                                                            width: '100%',
                                                            padding: '10px 12px',
                                                            background: 'rgba(255,255,255,0.1)',
                                                            border: `1px solid ${getToolbarStyle(toolbarStyle).borderColor}`,
                                                            borderRadius: '6px',
                                                            color: getToolbarStyle(toolbarStyle).textColor,
                                                            fontSize: '0.9rem',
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
                                            );
                                        }
                                    })()}

                                    {/* Second Value Input for Between */}
                                    {rule.selectedOption === 'Between' && (() => {
                                        return (
                                            <div>
                                                <label style={{
                                                    display: 'block',
                                                    color: 'rgba(255, 255, 255, 0.7)',
                                                    fontSize: '0.75rem',
                                                    marginBottom: '6px'
                                                }}>
                                                    To
                                                </label>
                                                <input
                                                    type={isDate ? "date" : "number"}
                                                    step={isDate ? undefined : "any"}
                                                    placeholder={isDate ? "YYYY-MM-DD" : "Enter a number"}
                                                    value={rule.filterValue2 || ''}
                                                    onChange={(e) => onUpdate(rule.id, 'filterValue2', e.target.value)}
                                                    onClick={(e) => e.stopPropagation()}
                                                    style={{
                                                        width: '100%',
                                                        padding: '10px 12px',
                                                        background: 'rgba(255,255,255,0.1)',
                                                        border: `1px solid ${getToolbarStyle(toolbarStyle).borderColor}`,
                                                        borderRadius: '6px',
                                                        color: getToolbarStyle(toolbarStyle).textColor,
                                                        fontSize: '0.9rem',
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
                                        );
                                    })()}
                                </div>
                            );
                        }
                        return null;
                    })()}

                    {rule.selectedColumn && columnOptions.length === 0 && (
                        <div style={{
                            padding: '12px',
                            background: 'rgba(255, 255, 255, 0.05)',
                            borderRadius: '6px',
                            color: 'rgba(255, 255, 255, 0.6)',
                            fontSize: '0.875rem',
                            textAlign: 'center'
                        }}>
                            No filter options available for this column type
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

