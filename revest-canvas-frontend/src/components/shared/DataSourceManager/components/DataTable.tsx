"use client";

import React from "react";
import { DataTableProps } from "../types";

export const DataTable: React.FC<DataTableProps> = ({
    columns,
    rows,
    maxRows = 10
}) => {
    if (!columns || columns.length === 0 || !rows || rows.length === 0) {
        return null;
    }

    const displayRows = rows.slice(0, maxRows);

    return (
        <div
            className="revest-scrollbar"
            style={{
                maxHeight: '500px',
                overflowY: 'auto',
                overflowX: 'auto',
                borderRadius: '8px',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                backgroundColor: 'rgba(0, 0, 0, 0.1)'
            }}
        >
            <table style={{
                width: '100%',
                borderCollapse: 'separate',
                borderSpacing: 0,
                color: 'inherit',
                fontSize: '0.875rem'
            }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                    <tr>
                        {columns.map((key, index) => (
                            <th key={`${key}-${index}`} style={{
                                padding: '12px 16px',
                                textAlign: 'left',
                                fontWeight: 600,
                                backgroundColor: 'rgba(0, 0, 0, 0.2)',
                                borderBottom: '2px solid rgba(255, 255, 255, 0.2)',
                                color: 'rgba(255, 255, 255, 0.95)',
                                textTransform: 'uppercase',
                                fontSize: '0.75rem',
                                letterSpacing: '0.5px',
                                whiteSpace: 'nowrap'
                            }}>{key}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {displayRows.map((row, rowIndex) => (
                        <tr key={rowIndex} style={{
                            backgroundColor: rowIndex % 2 === 0 ? 'transparent' : 'rgba(255, 255, 255, 0.03)',
                            transition: 'background-color 0.15s ease'
                        }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = rowIndex % 2 === 0 ? 'transparent' : 'rgba(255, 255, 255, 0.03)';
                            }}>
                            {row.map((value: any, colIndex: number) => (
                                <td key={colIndex} style={{
                                    padding: '12px 16px',
                                    borderBottom: `1px solid rgba(255, 255, 255, 0.08)`,
                                    color: 'rgba(255, 255, 255, 0.9)',
                                    whiteSpace: 'nowrap'
                                }}>{value ?? <span style={{ color: 'rgba(255, 255, 255, 0.4)', fontStyle: 'italic' }}>—</span>}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

