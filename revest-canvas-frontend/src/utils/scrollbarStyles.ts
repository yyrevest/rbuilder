/**
 * Shared scrollbar styles utility
 * Provides consistent scrollbar styling across the application
 */

import React from 'react';

const STYLE_ID = 'revest-scrollbar-styles';

/**
 * Initialize scrollbar styles - call this once in your app
 * This injects the CSS into the document head
 */
export const initScrollbarStyles = (): (() => void) => {
    // Check if styles are already injected
    if (document.getElementById(STYLE_ID)) {
        return () => { }; // Return empty cleanup function if already exists
    }

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
        .revest-scrollbar {
            scrollbar-width: thin;
            scrollbar-color: rgba(255, 255, 255, 0.25) rgba(0, 0, 0, 0.1);
        }

        .revest-scrollbar::-webkit-scrollbar {
            width: 10px;
            height: 10px;
        }

        .revest-scrollbar::-webkit-scrollbar-track {
            background: rgba(0, 0, 0, 0.15);
            border-radius: 10px;
            margin: 4px;
        }

        .revest-scrollbar::-webkit-scrollbar-thumb {
            background: linear-gradient(135deg, rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0.2));
            border-radius: 10px;
            border: 2px solid rgba(0, 0, 0, 0.1);
            transition: all 0.2s ease;
        }

        .revest-scrollbar::-webkit-scrollbar-thumb:hover {
            background: linear-gradient(135deg, rgba(255, 255, 255, 0.5), rgba(255, 255, 255, 0.4));
            border: 2px solid rgba(0, 0, 0, 0.15);
        }

        .revest-scrollbar::-webkit-scrollbar-thumb:active {
            background: linear-gradient(135deg, rgba(255, 255, 255, 0.6), rgba(255, 255, 255, 0.5));
        }

        .revest-scrollbar::-webkit-scrollbar-corner {
            background: rgba(0, 0, 0, 0.15);
            border-radius: 10px;
        }
    `;
    document.head.appendChild(style);

    // Return cleanup function
    return () => {
        const existingStyle = document.getElementById(STYLE_ID);
        if (existingStyle) {
            document.head.removeChild(existingStyle);
        }
    };
};

/**
 * React hook to initialize scrollbar styles
 * Use this in components that need scrollbar styling
 */
export const useScrollbarStyles = () => {
    React.useEffect(() => {
        return initScrollbarStyles();
    }, []);
};

