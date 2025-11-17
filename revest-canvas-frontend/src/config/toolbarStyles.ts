/**
 * Shared toolbar styles configuration
 * This ensures consistent toolbar styling across all components
 */

export interface ToolbarStyle {
    background: string;
    shadow: string;
    borderColor?: string;
    textColor?: string;
}

export const TOOLBAR_STYLES: Record<string, ToolbarStyle> = {
    gradient: {
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        shadow: "0 4px 16px rgba(0, 0, 0, 0.2), 0 2px 4px rgba(0, 0, 0, 0.1)",
        borderColor: "rgba(255, 255, 255, 0.2)",
        textColor: "#ffffff"
    },
    blue: {
        background: "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)",
        shadow: "0 4px 16px rgba(59, 130, 246, 0.2), 0 2px 4px rgba(59, 130, 246, 0.1)",
        borderColor: "rgba(255, 255, 255, 0.2)",
        textColor: "#ffffff"
    },
    purple: {
        background: "linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)",
        shadow: "0 4px 16px rgba(139, 92, 246, 0.2), 0 2px 4px rgba(139, 92, 246, 0.1)",
        borderColor: "rgba(255, 255, 255, 0.2)",
        textColor: "#ffffff"
    },
    green: {
        background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
        shadow: "0 4px 16px rgba(16, 185, 129, 0.2), 0 2px 4px rgba(16, 185, 129, 0.1)",
        borderColor: "rgba(255, 255, 255, 0.2)",
        textColor: "#ffffff"
    },
    dark: {
        background: "linear-gradient(135deg, #1f2937 0%, #111827 100%)",
        shadow: "0 4px 16px rgba(0, 0, 0, 0.3), 0 2px 4px rgba(0, 0, 0, 0.2)",
        borderColor: "rgba(255, 255, 255, 0.1)",
        textColor: "#ffffff"
    },
    light: {
        background: "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)",
        shadow: "0 4px 16px rgba(0, 0, 0, 0.08), 0 2px 4px rgba(0, 0, 0, 0.04)",
        borderColor: "rgba(0, 0, 0, 0.1)",
        textColor: "#1f2937"
    }
} as const;

export type ToolbarStyleKey = keyof typeof TOOLBAR_STYLES;

/**
 * Get toolbar style by key with fallback
 */
export const getToolbarStyle = (styleKey: ToolbarStyleKey = "gradient"): ToolbarStyle => {
    return TOOLBAR_STYLES[styleKey] || TOOLBAR_STYLES.gradient;
};

/**
 * Get all available toolbar style keys
 */
export const getToolbarStyleKeys = (): ToolbarStyleKey[] => {
    return Object.keys(TOOLBAR_STYLES) as ToolbarStyleKey[];
};

/**
 * Default toolbar style
 */
export const DEFAULT_TOOLBAR_STYLE: ToolbarStyleKey = "gradient";

/**
 * Global toolbar configuration
 * This ensures all components use the same toolbar style by default
 */
export const GLOBAL_TOOLBAR_CONFIG = {
    defaultStyle: DEFAULT_TOOLBAR_STYLE,
    allowPerComponentOverride: true, // Allow individual components to override
    enforceConsistency: false // Set to true to force all components to use the same style
} as const;
