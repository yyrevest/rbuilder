"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CgClose } from "react-icons/cg";
import { getToolbarStyle, ToolbarStyleKey } from "../../config/toolbarStyles";
import { useScrollbarStyles } from "../../utils/scrollbarStyles";

interface Tab {
    id: string;
    label: string;
    content: React.ReactNode;
}

interface StyledPopupProps {
    isOpen: boolean;
    onClose: () => void;
    children: React.ReactNode;
    title: string;
    toolbarStyle?: ToolbarStyleKey;
    width?: string | number;
    height?: string | number;
    maxWidth?: string | number;
    maxHeight?: string | number;
    showCloseButton?: boolean;
    tabs?: Tab[];
    defaultTab?: string;
}

export const StyledPopup: React.FC<StyledPopupProps> = ({ 
    isOpen, 
    onClose, 
    children, 
    title, 
    toolbarStyle = "gradient",
    width,
    height,
    maxWidth,
    maxHeight,
    showCloseButton = true,
    tabs,
    defaultTab
}) => {
    useScrollbarStyles();
    const style = getToolbarStyle(toolbarStyle);
    const [activeTab, setActiveTab] = useState<string>(defaultTab || (tabs && tabs.length > 0 ? tabs[0].id : ''));
    
    // Reset active tab when tabs change
    useEffect(() => {
        if (tabs && tabs.length > 0) {
            const defaultTabId = defaultTab || tabs[0].id;
            setActiveTab(defaultTabId);
        }
    }, [tabs, defaultTab]);

    // Add CSS animation keyframes for smooth blur animation
    useEffect(() => {
        const styleId = 'styled-popup-blur-animation';
        if (!document.getElementById(styleId)) {
            const styleElement = document.createElement('style');
            styleElement.id = styleId;
            styleElement.textContent = `
                @keyframes blurIn {
                    from {
                        backdrop-filter: blur(0px);
                        opacity: 0;
                    }
                    to {
                        backdrop-filter: blur(4px);
                        opacity: 1;
                    }
                }
                .styled-popup-backdrop {
                    animation: blurIn 0.3s linear forwards;
                }
            `;
            document.head.appendChild(styleElement);
        }

        return () => {
            // Cleanup on unmount
            const styleElement = document.getElementById(styleId);
            if (styleElement) {
                styleElement.remove();
            }
        };
    }, []);

    if (!isOpen) return null;

    // Use portal to render outside of CraftJS component tree
    const popupContent = (
        <div 
            className="styled-popup-backdrop"
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100vw',
                height: '100vh',
                backgroundColor: 'rgba(0,0,0,0.5)',
                zIndex: 99999,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                backdropFilter: 'blur(4px)'
            }}
            onClick={onClose}
        >
            <div style={{
                background: style.background,
                color: style.textColor,
                borderRadius: '12px',
                boxShadow: style.shadow,
                border: `1px solid ${style.borderColor}`,
                width: width === 'auto' ? 'fit-content' : (width || '90%'),
                maxWidth: maxWidth || (width === 'auto' ? '90%' : '800px'),
                height: height === 'auto' ? 'auto' : (height || (tabs && tabs.length > 0 ? '85vh' : '90vh')),
                maxHeight: maxHeight || (tabs && tabs.length > 0 ? '85vh' : undefined),
                position: 'relative',
                zIndex: 100000,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden'
            }} onClick={(e) => e.stopPropagation()}>
                <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    flexShrink: 0
                }}>
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        borderBottom: tabs ? 'none' : `1px solid ${style.borderColor}`,
                        padding: '1.5rem',
                    }}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0 }}>{title}</h2>
                        {showCloseButton && (
                            <button onClick={onClose} style={{
                                background: 'rgba(255,255,255,0.1)',
                                border: 'none',
                                borderRadius: '50%',
                                width: '32px',
                                height: '32px',
                                display: 'flex',
                                justifyContent: 'center',
                                alignItems: 'center',
                                cursor: 'pointer',
                                color: style.textColor,
                                fontSize: '1rem',
                            }}>
                                <CgClose />
                            </button>
                        )}
                    </div>
                    {tabs && tabs.length > 0 && (
                        <div style={{
                            display: 'flex',
                            borderBottom: `1px solid ${style.borderColor}`,
                            paddingLeft: '1.5rem',
                            paddingRight: '1.5rem',
                            gap: '0.5rem',
                            overflowX: 'auto'
                        }}>
                            {tabs.map((tab) => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    style={{
                                        padding: '0.75rem 1rem',
                                        border: 'none',
                                        background: 'transparent',
                                        color: activeTab === tab.id ? style.textColor : 'rgba(255, 255, 255, 0.6)',
                                        fontSize: '0.875rem',
                                        fontWeight: activeTab === tab.id ? 600 : 400,
                                        cursor: 'pointer',
                                        borderBottom: activeTab === tab.id ? `2px solid ${style.textColor}` : '2px solid transparent',
                                        transition: 'color 0.15s ease, border-bottom-color 0.15s ease',
                                        whiteSpace: 'nowrap',
                                        fontVariationSettings: 'normal'
                                    }}
                                    onMouseEnter={(e) => {
                                        if (activeTab !== tab.id) {
                                            e.currentTarget.style.color = 'rgba(255, 255, 255, 0.8)';
                                        }
                                    }}
                                    onMouseLeave={(e) => {
                                        if (activeTab !== tab.id) {
                                            e.currentTarget.style.color = 'rgba(255, 255, 255, 0.6)';
                                        }
                                    }}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <div
                    style={{
                        padding: '0',
                        overflow: 'hidden',
                        flex: (tabs && tabs.length > 0) ? 1 : ((height === 'auto' || !height) ? 'none' : 1),
                        minHeight: 0,
                        display: 'flex',
                        flexDirection: 'column'
                    }}
                >
                    {tabs && tabs.length > 0 ? (
                        tabs.find(tab => tab.id === activeTab)?.content || tabs[0].content
                    ) : (
                        children
                    )}
                </div>
            </div>
        </div>
    );

    // Render to document body using portal to ensure it's above everything
    if (typeof window !== 'undefined') {
        return createPortal(popupContent, document.body);
    }
    
    return null;
};
