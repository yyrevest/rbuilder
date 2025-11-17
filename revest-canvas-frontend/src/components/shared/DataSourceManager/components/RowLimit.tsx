"use client";

import React from "react";
import { FiChevronDown, FiChevronUp, FiTrash2 } from "react-icons/fi";
import { getToolbarStyle } from "../../../../config/toolbarStyles";
import { RowLimitProps } from "../types";

export const RowLimit: React.FC<RowLimitProps> = ({
    rowLimit,
    setRowLimit,
    isRowLimitExpanded,
    setIsRowLimitExpanded,
    toolbarStyle
}) => {
    if (rowLimit === null) {
        return null;
    }

    return (
        <div style={{
            marginTop: '1.5rem',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            borderRadius: '8px',
            backgroundColor: 'rgba(0, 0, 0, 0.1)',
            overflow: 'hidden',
            transition: 'all 0.2s ease'
        }}>
            {/* Row Limit Header */}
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
                onClick={() => setIsRowLimitExpanded(!isRowLimitExpanded)}
                onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
                    {isRowLimitExpanded ? (
                        <FiChevronUp size={16} style={{ color: 'rgba(255, 255, 255, 0.7)' }} />
                    ) : (
                        <FiChevronDown size={16} style={{ color: 'rgba(255, 255, 255, 0.7)' }} />
                    )}
                    <span style={{
                        color: 'rgba(255, 255, 255, 0.95)',
                        fontSize: '0.9rem',
                        fontWeight: 500
                    }}>
                        Row Limit {rowLimit !== null ? `(${rowLimit} rows)` : ''}
                    </span>
                </div>
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        setRowLimit(null);
                        setIsRowLimitExpanded(true);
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

            {/* Row Limit Content */}
            {isRowLimitExpanded && (
                <div style={{ padding: '16px', borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
                    <label style={{
                        display: 'block',
                        color: 'rgba(255, 255, 255, 0.8)',
                        fontSize: '0.875rem',
                        marginBottom: '8px'
                    }}>
                        Number of rows
                    </label>
                    <input
                        type="number"
                        min="1"
                        step="1"
                        placeholder="Enter number of rows"
                        value={rowLimit !== null ? rowLimit : ''}
                        onChange={(e) => {
                            const value = e.target.value;
                            setRowLimit(value === '' ? null : parseInt(value, 10));
                        }}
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
            )}
        </div>
    );
};

