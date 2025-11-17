"use client";

import React from "react";
import { FiCheck, FiChevronDown, FiChevronUp, FiFilter } from "react-icons/fi";
import { ColumnSelectorProps } from "../types";

export const ColumnSelector: React.FC<ColumnSelectorProps> = ({
    columns,
    selectedColumns,
    isOpen,
    onToggle,
    onToggleColumn,
    onSelectAll,
    onDeselectAll,
    onSave
}) => {

    if (!columns || columns.length === 0) {
        return null;
    }

    return (
        <div style={{ marginBottom: '1rem', position: 'relative' }}>
            <button
                onClick={onToggle}
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '8px 12px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '6px',
                    color: 'rgba(255, 255, 255, 0.9)',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    transition: 'all 0.2s ease',
                    width: '100%',
                    justifyContent: 'space-between'
                }}
                onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)';
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <FiFilter size={14} />
                    <span>Select Columns ({selectedColumns.size} of {columns.length})</span>
                </div>
                {isOpen ? (
                    <FiChevronUp size={16} />
                ) : (
                    <FiChevronDown size={16} />
                )}
            </button>

            {isOpen && (
                <div
                    style={{
                        marginTop: '0.5rem',
                        background: 'rgba(0, 0, 0, 0.2)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        borderRadius: '8px',
                        maxHeight: '200px',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden'
                    }}
                >
                    {/* Scrollable Column List */}
                    <div
                        className="revest-scrollbar"
                        style={{
                            padding: '12px',
                            overflowY: 'auto',
                            flex: 1,
                            minHeight: 0
                        }}
                    >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            {columns.map((column) => {
                                const isSelected = selectedColumns.has(column);
                                return (
                                    <label
                                        key={column}
                                        onClick={() => onToggleColumn(column)}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.75rem',
                                            padding: '8px',
                                            cursor: 'pointer',
                                            borderRadius: '4px',
                                            transition: 'background-color 0.2s ease',
                                            backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.05)' : 'transparent'
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.backgroundColor = isSelected ? 'rgba(255, 255, 255, 0.05)' : 'transparent';
                                        }}
                                    >
                                        <div style={{
                                            width: '18px',
                                            height: '18px',
                                            border: `2px solid ${isSelected ? 'rgba(255, 255, 255, 0.7)' : 'rgba(255, 255, 255, 0.3)'}`,
                                            borderRadius: '4px',
                                            backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.2)' : 'transparent',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            transition: 'all 0.2s ease',
                                            pointerEvents: 'none'
                                        }}>
                                            {isSelected && <FiCheck size={12} style={{ color: 'rgba(255, 255, 255, 0.9)' }} />}
                                        </div>
                                        <span style={{
                                            color: 'rgba(255, 255, 255, 0.9)',
                                            fontSize: '0.875rem',
                                            userSelect: 'none',
                                            pointerEvents: 'none'
                                        }}>
                                            {column}
                                        </span>
                                    </label>
                                );
                            })}
                        </div>
                    </div>

                    {/* Fixed Button Container */}
                    <div style={{
                        padding: '12px',
                        borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                        display: 'flex',
                        gap: '0.5rem',
                        justifyContent: 'flex-end',
                        flexShrink: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.1)'
                    }}>
                        <button
                            onClick={onSelectAll}
                            style={{
                                padding: '6px 12px',
                                background: 'rgba(255, 255, 255, 0.1)',
                                border: '1px solid rgba(255, 255, 255, 0.2)',
                                borderRadius: '4px',
                                color: 'rgba(255, 255, 255, 0.9)',
                                cursor: 'pointer',
                                fontSize: '0.8rem',
                                transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                            }}
                        >
                            Select All
                        </button>
                        <button
                            onClick={onDeselectAll}
                            style={{
                                padding: '6px 12px',
                                background: 'rgba(255, 255, 255, 0.1)',
                                border: '1px solid rgba(255, 255, 255, 0.2)',
                                borderRadius: '4px',
                                color: 'rgba(255, 255, 255, 0.9)',
                                cursor: 'pointer',
                                fontSize: '0.8rem',
                                transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                            }}
                        >
                            Deselect All
                        </button>
                        <button
                            onClick={onSave}
                            disabled={selectedColumns.size === 0}
                            style={{
                                padding: '6px 16px',
                                background: selectedColumns.size === 0
                                    ? 'rgba(255, 255, 255, 0.05)'
                                    : 'rgba(255, 255, 255, 0.2)',
                                border: '1px solid rgba(255, 255, 255, 0.3)',
                                borderRadius: '4px',
                                color: selectedColumns.size === 0
                                    ? 'rgba(255, 255, 255, 0.4)'
                                    : 'rgba(255, 255, 255, 0.95)',
                                cursor: selectedColumns.size === 0 ? 'not-allowed' : 'pointer',
                                fontSize: '0.875rem',
                                fontWeight: 500,
                                transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={(e) => {
                                if (selectedColumns.size > 0) {
                                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)';
                                }
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = selectedColumns.size === 0
                                    ? 'rgba(255, 255, 255, 0.05)'
                                    : 'rgba(255, 255, 255, 0.2)';
                            }}
                        >
                            Save
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

