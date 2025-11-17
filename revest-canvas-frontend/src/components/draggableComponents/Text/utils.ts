import { Placeholder, TextProps } from "./types";

/**
 * Transforms user input into a valid placeholder identifier
 */
export const transformPlaceholderText = (input: string): string => {
    if (!input) return "";
    return input
        .toLowerCase()
        .replace(/\s+/g, '_')
        .replace(/[^a-z0-9_]/g, '');
};

/**
 * Creates a new placeholder with a unique ID
 */
export const createPlaceholder = (): Placeholder => {
    const newId = `placeholder_${Math.random().toString(36).substring(2, 8)}`;
    return {
        id: newId,
        text: "new_placeholder",
        promptDescription: "",
        isModified: false,
    };
};

/**
 * Updates a placeholder in the text props
 */
export const updatePlaceholderInProps = (
    props: TextProps,
    placeholderId: string,
    field: keyof Placeholder,
    value: string | boolean | number
): TextProps => {
    return {
        ...props,
        placeholders: props.placeholders.map((p: Placeholder) => {
            if (p.id === placeholderId) {
                const updatedPlaceholder = { ...p, [field]: value };
                if (field === 'text' && typeof value === 'string') {
                    updatedPlaceholder.isModified = p.isModified || value !== 'new_placeholder';
                }
                return updatedPlaceholder;
            }
            return p;
        })
    };
};

/**
 * Removes a placeholder from text and props
 */
export const removePlaceholderFromProps = (
    props: TextProps,
    placeholderId: string
): TextProps => {
    return {
        ...props,
        placeholders: props.placeholders.filter((p) => p.id !== placeholderId),
        text: props.text.replace(new RegExp(`\\$\\{${placeholderId}\\}`, 'g'), '')
    };
};

/**
 * Renders text with placeholder spans for display
 */
export const renderTextWithPlaceholders = (
    text: string,
    placeholders: Placeholder[]
): string => {
    let renderedText = text;
    placeholders.forEach(placeholder => {
        const placeholderRegex = new RegExp(`\\$\\{${placeholder.id}\\}`, 'g');
        const isModified = placeholder.isModified;

        const hasActualValue = placeholder.actual_value !== undefined && 
                               placeholder.actual_value !== null && 
                               placeholder.actual_value !== '';
        const displayText = hasActualValue ? String(placeholder.actual_value) : placeholder.text;

        let textColor, bgColor;
        if (hasActualValue) {
            textColor = '#1d4ed8'; bgColor = '#dbeafe'; // Blue for resolved values
        } else if (isModified) {
            textColor = '#166534'; bgColor = '#dcfce7'; // Green for modified placeholders
        } else {
            textColor = '#4b5563'; bgColor = '#f3f4f6'; // Gray for default
        }

        renderedText = renderedText.replace(placeholderRegex,
            `<span class="placeholder" data-placeholder-id="${placeholder.id}" contenteditable="false" style="color: ${textColor}; background-color: ${bgColor}; padding: 2px 4px; border-radius: 4px; cursor: pointer; font-weight: 500; display: inline-block;" title="Placeholder: ${displayText}">${displayText}</span>`
        );
    });
    return renderedText;
};

/**
 * Validates that data is suitable for placeholder filling (1 column, 1 row)
 */
export const validatePlaceholderData = (data: { columns: string[], rows: any[][] }): boolean => {
    return data.columns.length === 1 && data.rows.length === 1;
};

