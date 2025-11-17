"use client";

import React, { useEffect, useState } from 'react';
import { FiChevronDown, FiLoader } from 'react-icons/fi';
import { getToolbarStyle, ToolbarStyleKey } from '../../config/toolbarStyles';

interface ComboBoxProps {
    options: { label: string; value: string }[];
    onSelect: (value: string) => void;
    placeholder?: string;
    value?: string | null;
    toolbarStyle?: ToolbarStyleKey;
    isLoading?: boolean;
}

export const ComboBox: React.FC<ComboBoxProps> = ({ options, onSelect, placeholder = "Select an option", value = null, toolbarStyle = "gradient", isLoading = false }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [internalValue, setInternalValue] = useState<string | null>(null);
    const style = getToolbarStyle(toolbarStyle);

    // Use controlled value if provided, otherwise use internal state
    const selectedValue = value !== undefined ? value : internalValue;
    const selectedLabel = selectedValue ? options.find(opt => opt.value === selectedValue)?.label || selectedValue : null;

    // Ensure spin animation is available
    useEffect(() => {
        const styleId = 'comboBox-spin-animation';
        if (!document.getElementById(styleId)) {
            const style = document.createElement('style');
            style.id = styleId;
            style.textContent = `
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            `;
            document.head.appendChild(style);
        }
    }, []);

    const handleSelect = (option: { label: string; value: string }) => {
        if (value === undefined) {
            setInternalValue(option.value);
        }
        onSelect(option.value);
        setIsOpen(false);
    };

    return (
        <div style={{ position: 'relative', width: '100%', fontFamily: 'sans-serif' }}>
            <button
                onClick={() => !isLoading && setIsOpen(!isOpen)}
                disabled={isLoading}
                style={{
                    width: '100%',
                    padding: '10px 12px',
                    background: 'rgba(255,255,255,0.1)',
                    border: `1px solid ${style.borderColor}`,
                    borderRadius: '6px',
                    color: style.textColor,
                    textAlign: 'left',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: isLoading ? 'wait' : 'pointer',
                    fontSize: '0.9rem',
                    opacity: isLoading ? 0.7 : 1,
                }}
            >
                {isLoading ? (
                    <>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <FiLoader style={{ animation: 'spin 1s linear infinite' }} />
                            Loading models...
                        </span>
                    </>
                ) : (
                    <span>{selectedLabel || placeholder}</span>
                )}
                {!isLoading && (
                    <FiChevronDown style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
                )}
            </button>
            {isOpen && !isLoading && (
                <ul style={{
                    position: 'absolute',
                    top: 'calc(100% + 4px)',
                    left: 0,
                    right: 0,
                    background: style.background,
                    border: `1px solid ${style.borderColor}`,
                    borderRadius: '6px',
                    padding: '4px',
                    margin: 0,
                    listStyle: 'none',
                    zIndex: 1000,
                    maxHeight: '200px',
                    overflowY: 'auto',
                    boxShadow: style.shadow
                }}>
                    {options.map((option) => (
                        <li
                            key={option.value}
                            onClick={() => handleSelect(option)}
                            style={{
                                padding: '8px 12px',
                                color: style.textColor,
                                cursor: 'pointer',
                                borderRadius: '4px',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.1)')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                        >
                            {option.label}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};
