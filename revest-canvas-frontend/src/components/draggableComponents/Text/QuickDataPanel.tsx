"use client";

import React, { useState } from "react";
import { FiSave } from "react-icons/fi";
import { Placeholder } from "./types";

interface QuickDataPanelProps {
    placeholder: Placeholder | null;
    onSave: (value: string) => void;
}

const QuickDataPanel: React.FC<QuickDataPanelProps> = ({ placeholder, onSave }) => {
    const [selectedRow, setSelectedRow] = useState<string | null>(null);
    const [dateType, setDateType] = useState<'today' | 'last-day' | 'specific'>('today');
    const [specificDate, setSpecificDate] = useState<string>('');

    const getDateValue = (): string => {
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        switch (dateType) {
            case 'today':
                return today.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
            case 'last-day':
                return yesterday.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
            case 'specific':
                if (specificDate) {
                    const date = new Date(specificDate);
                    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
                }
                return '';
            default:
                return '';
        }
    };

    const quickDataOptions = [
        { id: 'dates', label: 'Dates' },
        { id: 'currency', label: 'Currency' }
    ];

    const buttonStyle = (isActive: boolean) => ({
        padding: '0.75rem 1rem',
        textAlign: 'left' as const,
        background: isActive ? 'rgba(59, 130, 246, 0.3)' : 'rgba(255, 255, 255, 0.05)',
        border: `1px solid ${isActive ? 'rgba(59, 130, 246, 0.5)' : 'rgba(255, 255, 255, 0.1)'}`,
        borderRadius: '6px',
        color: isActive ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.7)',
        fontSize: '0.875rem',
        fontWeight: isActive ? 500 : 400,
        cursor: 'pointer',
        transition: 'all 0.2s ease'
    });

    const canSave = (selectedRow === 'dates' && (!dateType || dateType !== 'specific' || specificDate)) || selectedRow === 'currency';

    return (
        <div style={{
            display: 'flex',
            height: '100%',
            minHeight: '400px',
            overflow: 'hidden'
        }}>
            {/* Left Sidebar - List of Options */}
            <div style={{
                width: '200px',
                borderRight: '1px solid rgba(255, 255, 255, 0.2)',
                padding: '1rem',
                overflowY: 'auto',
                flexShrink: 0
            }} className="revest-scrollbar">
                <h3 style={{
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: 'rgba(255, 255, 255, 0.9)',
                    marginBottom: '1rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                }}>
                    Quick Data
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {quickDataOptions.map((option) => (
                        <button
                            key={option.id}
                            onClick={() => setSelectedRow(option.id)}
                            style={buttonStyle(selectedRow === option.id)}
                            onMouseEnter={(e) => {
                                if (selectedRow !== option.id) {
                                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                                }
                            }}
                            onMouseLeave={(e) => {
                                if (selectedRow !== option.id) {
                                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                                }
                            }}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Right Content - Settings Panel with Fixed Footer */}
            <div style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden'
            }}>
                {/* Scrollable Content Area */}
                <div style={{
                    flex: '1 1 auto',
                    padding: '1.5rem',
                    overflowY: 'auto',
                    minHeight: 0
                }} className="revest-scrollbar">
                    {selectedRow === 'dates' && (
                        <div>
                            <h3 style={{
                                fontSize: '1.125rem',
                                fontWeight: 600,
                                color: 'rgba(255, 255, 255, 0.9)',
                                marginBottom: '1.5rem'
                            }}>
                                Date Settings
                            </h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                <div>
                                    <label style={{
                                        display: 'block',
                                        fontSize: '0.875rem',
                                        fontWeight: 500,
                                        color: 'rgba(255, 255, 255, 0.8)',
                                        marginBottom: '0.5rem'
                                    }}>
                                        Date Type
                                    </label>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                        <button onClick={() => setDateType('today')} style={buttonStyle(dateType === 'today')}>
                                            Today's date
                                        </button>
                                        <button onClick={() => setDateType('last-day')} style={buttonStyle(dateType === 'last-day')}>
                                            Last day
                                        </button>
                                        <button onClick={() => setDateType('specific')} style={buttonStyle(dateType === 'specific')}>
                                            Specific day
                                        </button>
                                    </div>
                                </div>
                                {dateType === 'specific' && (
                                    <div>
                                        <label style={{
                                            display: 'block',
                                            fontSize: '0.875rem',
                                            fontWeight: 500,
                                            color: 'rgba(255, 255, 255, 0.8)',
                                            marginBottom: '0.5rem'
                                        }}>
                                            Select Date
                                        </label>
                                        <input
                                            type="date"
                                            value={specificDate}
                                            onChange={(e) => setSpecificDate(e.target.value)}
                                            style={{
                                                width: '100%',
                                                padding: '0.75rem',
                                                background: 'rgba(255, 255, 255, 0.1)',
                                                border: '1px solid rgba(255, 255, 255, 0.2)',
                                                borderRadius: '6px',
                                                color: 'rgba(255, 255, 255, 0.9)',
                                                fontSize: '0.875rem',
                                                outline: 'none'
                                            }}
                                            onFocus={(e) => {
                                                e.target.style.borderColor = 'rgba(59, 130, 246, 0.5)';
                                            }}
                                            onBlur={(e) => {
                                                e.target.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                                            }}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                    {selectedRow === 'currency' && (
                        <div>
                            <h3 style={{
                                fontSize: '1.125rem',
                                fontWeight: 600,
                                color: 'rgba(255, 255, 255, 0.9)',
                                marginBottom: '1.5rem'
                            }}>
                                Currency Settings
                            </h3>
                            <p style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.9rem' }}>
                                Currency settings will be available here.
                            </p>
                        </div>
                    )}
                    {!selectedRow && (
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            height: '100%',
                            color: 'rgba(255, 255, 255, 0.5)',
                            fontSize: '0.9rem'
                        }}>
                            Select an option from the left to configure settings
                        </div>
                    )}
                </div>

                {/* Fixed Footer - Divider and Save Button */}
                <div style={{
                    flexShrink: 0,
                    padding: '0 1.5rem'
                }}>
                    {/* Divider */}
                    <div style={{
                        marginTop: '1.5rem',
                        marginBottom: '1rem',
                        borderTop: '1px solid rgba(255, 255, 255, 0.2)'
                    }} />

                    {/* Save Button */}
                    <div style={{
                        display: 'flex',
                        justifyContent: 'flex-start',
                        alignItems: 'center',
                        padding: '0 0 1rem 0',
                        flexDirection: 'column',
                        gap: '12px'
                    }}>
                        <button
                            onClick={() => {
                                if (selectedRow === 'dates') {
                                    const dateValue = getDateValue();
                                    console.log('QuickDataPanel: Saving date value:', dateValue);
                                    if (dateValue) {
                                        console.log('QuickDataPanel: Calling onSave with:', dateValue);
                                        onSave(dateValue);
                                    } else {
                                        console.log('QuickDataPanel: dateValue is empty');
                                    }
                                } else if (selectedRow === 'currency') {
                                    // Handle currency save when implemented
                                    console.log('Currency save not yet implemented');
                                }
                            }}
                            disabled={!canSave}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                padding: '12px 24px',
                                background: canSave ? 'rgba(34, 197, 94, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                                border: `1px solid ${canSave ? 'rgba(34, 197, 94, 0.4)' : 'rgba(255, 255, 255, 0.2)'}`,
                                borderRadius: '8px',
                                color: canSave ? 'rgba(34, 197, 94, 0.9)' : 'rgba(255, 255, 255, 0.4)',
                                cursor: canSave ? 'pointer' : 'not-allowed',
                                fontSize: '0.9rem',
                                fontWeight: 500,
                                transition: 'all 0.2s ease',
                                opacity: canSave ? 1 : 0.5
                            }}
                            onMouseEnter={(e) => {
                                if (canSave) {
                                    e.currentTarget.style.background = 'rgba(34, 197, 94, 0.3)';
                                    e.currentTarget.style.borderColor = 'rgba(34, 197, 94, 0.5)';
                                }
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = canSave ? 'rgba(34, 197, 94, 0.2)' : 'rgba(255, 255, 255, 0.05)';
                                e.currentTarget.style.borderColor = canSave ? 'rgba(34, 197, 94, 0.4)' : 'rgba(255, 255, 255, 0.2)';
                            }}
                        >
                            <FiSave size={18} />
                            <span>Save</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default QuickDataPanel;

