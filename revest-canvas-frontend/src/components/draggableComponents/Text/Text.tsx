"use client";

import { useEditor, useNode } from "@craftjs/core";
import { useDisclosure } from "@heroui/react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ContentEditable from "react-contenteditable";
import { RiInputMethodLine } from "react-icons/ri";
import { ToolbarStyleKey } from "../../../config/toolbarStyles";
import { ComponentToolbar } from "../../shared/ComponentToolbar";
import { TablePopup } from "../../shared/DataSourceManager/DataSourceManager";
import { Placeholder, TextProps } from "./types";
import { 
    createPlaceholder, 
    updatePlaceholderInProps, 
    removePlaceholderFromProps, 
    renderTextWithPlaceholders,
    validatePlaceholderData 
} from "./utils";
import PlaceholderContextMenu from "./PlaceholderContextMenu";
import QuickDataPanel from "./QuickDataPanel";
import TextSettings from "./TextSettings";

const Text = ({
    text,
    fontSize,
    align,
    weight,
    mt,
    mr,
    mb,
    ml,
    color,
    placeholders = [],
    toolbarStyle = "gradient"
}: TextProps) => {
    const { actions, query } = useEditor();
    const { connectors: { connect, drag }, id, isHovered, isSelected } = useNode((node) => ({
        id: node.id,
        isHovered: node.events.hovered,
        isSelected: node.events.selected
    }));

    const [isEditable, setIsEditable] = useState(false);
    const contentEditableRef = useRef<HTMLElement>(null);
    const { isOpen: isPopupOpen, onOpen: onPopupOpen, onClose: onPopupClose } = useDisclosure();
    const [selectedPlaceholder, setSelectedPlaceholder] = useState<Placeholder | null>(null);
    const [justCreatedPlaceholderId, setJustCreatedPlaceholderId] = useState<string | null>(null);
    const [contextMenu, setContextMenu] = useState<{ 
        isOpen: boolean; 
        placeholderId: string | null; 
        position: { x: number; y: number } | null 
    }>({ isOpen: false, placeholderId: null, position: null });

    useEffect(() => {
        if (!isSelected) {
            setIsEditable(false);
        }
    }, [isSelected]);

    // Focus and set cursor after adding a placeholder
    useEffect(() => {
        if (justCreatedPlaceholderId && contentEditableRef.current) {
            const el = contentEditableRef.current;
            const placeholderSpan = el.querySelector(`span[data-placeholder-id="${justCreatedPlaceholderId}"]`);

            if (placeholderSpan) {
                setTimeout(() => {
                    const range = document.createRange();
                    const sel = window.getSelection();
                    if (sel) {
                        const spaceNode = document.createTextNode('\u00A0'); // Non-breaking space
                        placeholderSpan.parentNode?.insertBefore(spaceNode, placeholderSpan.nextSibling);
                        range.setStart(spaceNode, 1);
                        range.collapse(true);
                        sel.removeAllRanges();
                        sel.addRange(range);
                    }
                }, 0);
            }
            setJustCreatedPlaceholderId(null);
        }
    }, [justCreatedPlaceholderId]);

    const renderedTextWithPlaceholders = useMemo(() => {
        return renderTextWithPlaceholders(text, placeholders);
    }, [text, placeholders]);

    const updatePlaceholder = useCallback((placeholderId: string, field: keyof Placeholder, value: string | boolean | number) => {
        actions.setProp(id, (props: TextProps) => {
            // Mutate props directly for Craft.js
            const placeholderIndex = props.placeholders.findIndex(p => p.id === placeholderId);
            if (placeholderIndex !== -1) {
                props.placeholders[placeholderIndex] = {
                    ...props.placeholders[placeholderIndex],
                    [field]: value
                };
                if (field === 'text' && typeof value === 'string') {
                    props.placeholders[placeholderIndex].isModified = 
                        props.placeholders[placeholderIndex].isModified || value !== 'new_placeholder';
                }
            }
        });
    }, [actions, id]);

    const removePlaceholder = useCallback((idToRemove: string) => {
        actions.setProp(id, (props: TextProps) => {
            // Mutate props directly for Craft.js
            props.placeholders = props.placeholders.filter((p) => p.id !== idToRemove);
            props.text = props.text.replace(new RegExp(`\\$\\{${idToRemove}\\}`, 'g'), '');
        });
    }, [actions, id]);

    const handleTextChange = useCallback((e: any) => {
        const html = e.target.value;
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;

        // Preserve placeholders - replace them with their ID markers before processing
        placeholders.forEach(placeholder => {
            const placeholderSpans = tempDiv.querySelectorAll(`span[data-placeholder-id="${placeholder.id}"]`);
            placeholderSpans.forEach(span => {
                // Replace with marker to preserve position
                span.parentNode?.replaceChild(document.createTextNode(`\${${placeholder.id}}`), span);
            });
        });

        let newRawText = tempDiv.textContent || '';

        // Handle /ph shortcut for creating new placeholders
        if (newRawText.includes('/ph')) {
            const newPlaceholder = createPlaceholder();
            newRawText = newRawText.replace('/ph', `\${${newPlaceholder.id}}`);
            actions.setProp(id, (props: TextProps) => {
                props.text = newRawText;
                props.placeholders.push(newPlaceholder);
            });
            setJustCreatedPlaceholderId(newPlaceholder.id);
            return;
        }

        // Filter out placeholders that are no longer in the text
        const finalPlaceholders = placeholders.filter(p => newRawText.includes(`\${${p.id}}`));

        // Only update if text actually changed
        if (newRawText !== text || finalPlaceholders.length !== placeholders.length) {
            actions.setProp(id, (props: TextProps) => {
                props.text = newRawText;
                props.placeholders = finalPlaceholders;
            });
        }
    }, [placeholders, actions, id, text]);

    const handleClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
        // Close context menu if open
        if (contextMenu.isOpen) {
            setContextMenu({ isOpen: false, placeholderId: null, position: null });
        }

        setIsEditable(true);
        const target = e.target as HTMLElement;
        const placeholderSpan = target.closest('span[data-placeholder-id]');

        if (placeholderSpan) {
            e.stopPropagation(); // Prevent text editing when clicking a placeholder
            setIsEditable(false);
            const placeholderId = placeholderSpan.getAttribute('data-placeholder-id');
            const placeholder = placeholders.find((p) => p.id === placeholderId);
            if (placeholder) {
                setSelectedPlaceholder(placeholder);
                onPopupOpen(); // Open TablePopup instead of edit modal
            }
        }
    }, [placeholders, onPopupOpen, contextMenu.isOpen]);

    const handleContextMenu = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
        const target = e.target as HTMLElement;
        const placeholderSpan = target.closest('span[data-placeholder-id]');

        if (placeholderSpan) {
            e.preventDefault();
            e.stopPropagation();
            
            const placeholderId = placeholderSpan.getAttribute('data-placeholder-id');
            if (placeholderId) {
                setContextMenu({
                    isOpen: true,
                    placeholderId,
                    position: { x: e.clientX, y: e.clientY }
                });
            }
        }
    }, []);

    const handleDataFiltered = useCallback((data: { columns: string[], rows: Record<string, any>[] }) => {
        if (!selectedPlaceholder) return;

        // Extract the single cell value
        const columnKey = data.columns[0].toLowerCase().replace(/\s+/g, '_');
        const cellValue = data.rows[0][columnKey] ?? '';

        // Update the placeholder's actual_value
        updatePlaceholder(selectedPlaceholder.id, 'actual_value', cellValue);
        onPopupClose();
    }, [selectedPlaceholder, updatePlaceholder, onPopupClose]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (!isEditable) return;

        const selection = window.getSelection();
        if (!selection || !selection.rangeCount) return;

        const range = selection.getRangeAt(0);
        let startContainer = range.startContainer;

        // If startContainer is a text node, get its parent
        if (startContainer.nodeType === Node.TEXT_NODE) {
            startContainer = startContainer.parentElement || startContainer;
        }

        // Check if cursor is inside a placeholder
        const placeholderSpan = (startContainer as HTMLElement)?.closest?.('span[data-placeholder-id]');

        if (placeholderSpan) {
            // Allow arrow keys for navigation
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                range.setStartBefore(placeholderSpan);
                range.collapse(true);
                selection.removeAllRanges();
                selection.addRange(range);
                return;
            }
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                range.setStartAfter(placeholderSpan);
                range.collapse(true);
                selection.removeAllRanges();
                selection.addRange(range);
                return;
            }

            // Prevent all other editing operations inside placeholders
            if (e.key === 'Backspace' || e.key === 'Delete' || (e.key.length === 1 && !e.ctrlKey && !e.metaKey)) {
                e.preventDefault();
                // Move cursor to after the placeholder
                range.setStartAfter(placeholderSpan);
                range.collapse(true);
                selection.removeAllRanges();
                selection.addRange(range);
            }
        }
    }, [isEditable]);

    const handleAddPlaceholder = () => {
        const newPlaceholder = createPlaceholder();
        actions.setProp(id, (props: TextProps) => {
            props.text = (props.text || "") + `\${${newPlaceholder.id}}`;
            props.placeholders.push(newPlaceholder);
        });
    };

    const isActive = isHovered || isSelected;
    const borderClass = isActive ? "border-primary-400" : "border-transparent";

    return (
        <>
            <div
                ref={(ref: HTMLDivElement | null) => { if (ref) connect(ref) }}
                data-id={id}
                suppressHydrationWarning
                style={{ margin: `${mt}px ${mr}px ${mb}px ${ml}px` }}
                className={`border ${borderClass} border-dashed p-2 relative`}
                onClick={handleClick}
                onContextMenu={handleContextMenu}
            >
                <ComponentToolbar
                    displayName="Text"
                    isActive={isActive}
                    toolbarStyle={toolbarStyle}
                    onMove={(ref) => { if (ref) drag(ref); }}
                    onDelete={() => actions.delete(id)}
                    canDelete={query.node(id).isDeletable()}
                    extraActions={
                        <div
                            className="flex items-center gap-1 cursor-pointer hover:bg-white/20 transition-colors px-2 py-1 rounded text-xs"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleAddPlaceholder();
                            }}
                        >
                            <RiInputMethodLine className="text-sm" />
                            Add placeholder
                        </div>
                    }
                />

                <ContentEditable
                    innerRef={contentEditableRef}
                    disabled={!isEditable}
                    html={renderedTextWithPlaceholders}
                    onChange={handleTextChange}
                    onKeyDown={handleKeyDown}
                    style={{
                        fontSize: `${fontSize}px`,
                        fontWeight: weight,
                        color: color,
                        textAlign: align,
                        outline: "none",
                        minHeight: '1.2em',
                        lineHeight: '1.5'
                    }}
                />
            </div>
            <TablePopup
                isOpen={isPopupOpen}
                onClose={onPopupClose}
                toolbarStyle={toolbarStyle}
                onDataFiltered={handleDataFiltered}
                validateData={validatePlaceholderData}
                title="Placeholder filling"
                tabs={[
                    {
                        id: 'data-source',
                        label: 'Data Source',
                        content: (
                            <div>
                                <p style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.9rem', marginBottom: '1rem' }}>
                                    Select and configure your data source for this placeholder.
                                </p>
                            </div>
                        )
                    },
                    {
                        id: 'quick-data',
                        label: 'Quick Data',
                        content: <QuickDataPanel 
                            placeholder={selectedPlaceholder}
                            onSave={(value) => {
                                console.log('Text: QuickDataPanel onSave called', { value, selectedPlaceholder });
                                if (selectedPlaceholder) {
                                    console.log('Text: Calling updatePlaceholder', selectedPlaceholder.id, 'actual_value', value);
                                    updatePlaceholder(selectedPlaceholder.id, 'actual_value', value);
                                    onPopupClose();
                                } else {
                                    console.log('Text: No selectedPlaceholder when onSave called');
                                }
                            }}
                        />
                    }
                ]}
                defaultTab="data-source"
            />
            
            {/* Context Menu for Placeholders */}
            {contextMenu.isOpen && contextMenu.position && (
                <PlaceholderContextMenu
                    position={contextMenu.position}
                    placeholderId={contextMenu.placeholderId}
                    onDelete={() => {
                        if (contextMenu.placeholderId) {
                            removePlaceholder(contextMenu.placeholderId);
                            setContextMenu({ isOpen: false, placeholderId: null, position: null });
                        }
                    }}
                    onClose={() => setContextMenu({ isOpen: false, placeholderId: null, position: null })}
                    toolbarStyle={toolbarStyle}
                />
            )}
        </>
    );
};

// --- CRAFT.JS CONFIGURATION --- //

Text.craft = {
    custom: {
        displayName: "Text"
    },
    props: {
        text: "This is a text component. Click to edit or type /ph to add a placeholder.",
        fontSize: 16,
        align: "left",
        weight: 400,
        mt: 0,
        mr: 0,
        mb: 0,
        ml: 0,
        color: "#000000",
        placeholders: [],
        toolbarStyle: "gradient"
    } as TextProps,
    related: {
        settings: TextSettings
    },
    rules: {
        canDrop: (targetNode: any) => {
            // This rule ensures the Text component can only be dropped directly onto a 'Page' component.
            // You can customize this logic if needed.
            return targetNode?.data?.displayName === 'Page';
        }
    }
};

export default Text;
