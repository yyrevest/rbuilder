"use client";

import { useEditor, useNode } from "@craftjs/core";
import { Accordion, AccordionItem, Button, Input } from "@heroui/react";
import React, { useRef, useState, useCallback } from "react";
import { ToolbarStyleKey } from "../../config/toolbarStyles";
import { SettingSlider, updateProp } from "../../utils/componentUtils";
import { ComponentToolbar } from "../shared/ComponentToolbar";

// Types
interface ImageProps {
    src: string;
    alt: string;
    width: number;
    height?: number;
    mt: number;
    mr: number;
    mb: number;
    ml: number;
    align: "left" | "center" | "right";
    borderRadius: number;
    toolbarStyle?: ToolbarStyleKey;
}

// Constants
const ITEM_CLASSES = {
    title: "text-sm text-default-600 font-bold",
    trigger: "py-3"
} as const;

// Main Image Component
const Image = ({
    src,
    alt,
    width,
    height,
    mt,
    mr,
    mb,
    ml,
    align,
    borderRadius,
    toolbarStyle = "gradient"
}: ImageProps) => {
    const { actions, query } = useEditor();
    const { connectors: { connect, drag }, id, name, customName, isHovered, isSelected } = useNode((node) => ({
        id: node.id,
        name: node.data.name,
        customName: node.data.custom.displayName,
        isHovered: node.events.hovered,
        isSelected: node.events.selected
    }));

    const isActive = isHovered || isSelected;
    const borderClass = isActive ? "border-primary-400" : "border-transparent";
    const displayName = customName === "<br>" ? "" : customName === "" ? name : customName;
    const imageContainerRef = useRef<HTMLDivElement>(null);
    const [isResizing, setIsResizing] = useState(false);

    const alignmentStyles = {
        left: "flex justify-start",
        center: "flex justify-center",
        right: "flex justify-end"
    };

    const handleResizeStart = useCallback((e: React.MouseEvent, corner: string) => {
        e.stopPropagation();
        e.preventDefault();
        
        if (!imageContainerRef.current) return;
        
        const rect = imageContainerRef.current.getBoundingClientRect();
        const parentRect = imageContainerRef.current.parentElement?.getBoundingClientRect();
        
        if (!parentRect) return;

        // Calculate initial dimensions in pixels
        const currentWidthPx = rect.width;
        const currentHeightPx = height || rect.height;

        const startX = e.clientX;
        const startY = e.clientY;
        const startWidth = currentWidthPx;
        const startHeight = currentHeightPx;

        setIsResizing(true);

        const handleMouseMove = (moveEvent: MouseEvent) => {
            if (!imageContainerRef.current || !parentRect) return;

            const deltaX = moveEvent.clientX - startX;
            const deltaY = moveEvent.clientY - startY;
            
            let newWidth = startWidth;
            let newHeight = startHeight;

            // Calculate resize based on corner
            if (corner.includes('e')) { // east (right)
                newWidth = Math.max(50, startWidth + deltaX);
            }
            if (corner.includes('w')) { // west (left)
                newWidth = Math.max(50, startWidth - deltaX);
            }
            if (corner.includes('s')) { // south (bottom)
                newHeight = Math.max(50, startHeight + deltaY);
            }
            if (corner.includes('n')) { // north (top)
                newHeight = Math.max(50, startHeight - deltaY);
            }

            // Convert width to percentage based on parent container
            const parentWidth = parentRect.width;
            const newWidthPercent = Math.min(100, Math.max(10, (newWidth / parentWidth) * 100));

            actions.setProp(id, (props: any) => {
                props.width = newWidthPercent;
                props.height = newHeight;
            });
        };

        const handleMouseUp = () => {
            setIsResizing(false);
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    }, [width, height, actions, id]);

    return (
        <div
            ref={(ref: HTMLDivElement | null) => { if (ref) connect(ref) }}
            data-id={id}
            suppressHydrationWarning
            style={{
                margin: `${mt}px ${mr}px ${mb}px ${ml}px`
            }}
            className={`relative border ${borderClass} border-dashed`}
        >
            <ComponentToolbar
                displayName={displayName}
                isActive={isActive}
                toolbarStyle={toolbarStyle}
                onMove={(ref) => { if (ref) drag(ref) }}
                onDelete={() => {
                    try {
                        if (id) {
                            const nodeExists = query.node(id).get();
                            if (nodeExists) {
                                actions.delete(id);
                            }
                        }
                    } catch (error) {
                        console.warn('Node deletion failed:', error);
                    }
                }}
                canDelete={query.node(id).isDeletable()}
            />

            <div className={alignmentStyles[align]} ref={imageContainerRef}>
                {src ? (
                    <div className="relative" style={{ width: `${width}%`, position: 'relative' }}>
                        <img
                            src={src}
                            alt={alt}
                            style={{
                                width: '100%',
                                height: height ? `${height}px` : 'auto',
                                borderRadius: `${borderRadius}px`,
                                maxWidth: '100%',
                                objectFit: 'contain',
                                display: 'block'
                            }}
                            onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                                target.parentElement!.innerHTML = `
                                    <div style="
                                        padding: 40px;
                                        background: #f3f4f6;
                                        border: 2px dashed #d1d5db;
                                        border-radius: ${borderRadius}px;
                                        text-align: center;
                                        color: #6b7280;
                                        width: 100%;
                                        max-width: 100%;
                                    ">
                                        <p style="margin: 0; font-size: 14px;">Failed to load image</p>
                                        <p style="margin: 4px 0 0 0; font-size: 12px;">Please check the URL</p>
                                    </div>
                                `;
                            }}
                        />
                        {/* Resize Handles - Only show when active */}
                        {isActive && (
                            <>
                                {/* Top-left */}
                                <div
                                    className="absolute -top-1 -left-1 w-3 h-3 bg-blue-500 border-2 border-white rounded cursor-nwse-resize z-50"
                                    style={{ cursor: 'nwse-resize' }}
                                    onMouseDown={(e) => handleResizeStart(e, 'nw')}
                                />
                                {/* Top-right */}
                                <div
                                    className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 border-2 border-white rounded cursor-nesw-resize z-50"
                                    style={{ cursor: 'nesw-resize' }}
                                    onMouseDown={(e) => handleResizeStart(e, 'ne')}
                                />
                                {/* Bottom-left */}
                                <div
                                    className="absolute -bottom-1 -left-1 w-3 h-3 bg-blue-500 border-2 border-white rounded cursor-nesw-resize z-50"
                                    style={{ cursor: 'nesw-resize' }}
                                    onMouseDown={(e) => handleResizeStart(e, 'sw')}
                                />
                                {/* Bottom-right */}
                                <div
                                    className="absolute -bottom-1 -right-1 w-3 h-3 bg-blue-500 border-2 border-white rounded cursor-nwse-resize z-50"
                                    style={{ cursor: 'nwse-resize' }}
                                    onMouseDown={(e) => handleResizeStart(e, 'se')}
                                />
                            </>
                        )}
                    </div>
                ) : (
                    <div
                        className="relative"
                        style={{
                            width: `${width}%`,
                            height: height ? `${height}px` : '200px',
                            borderRadius: `${borderRadius}px`,
                            background: '#f3f4f6',
                            border: '2px dashed #d1d5db',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#6b7280',
                            fontSize: '14px'
                        }}
                    >
                        No image URL provided
                        {/* Resize Handles - Only show when active */}
                        {isActive && (
                            <>
                                <div
                                    className="absolute -top-1 -left-1 w-3 h-3 bg-blue-500 border-2 border-white rounded cursor-nwse-resize z-50"
                                    onMouseDown={(e) => handleResizeStart(e, 'nw')}
                                />
                                <div
                                    className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 border-2 border-white rounded cursor-nesw-resize z-50"
                                    onMouseDown={(e) => handleResizeStart(e, 'ne')}
                                />
                                <div
                                    className="absolute -bottom-1 -left-1 w-3 h-3 bg-blue-500 border-2 border-white rounded cursor-nesw-resize z-50"
                                    onMouseDown={(e) => handleResizeStart(e, 'sw')}
                                />
                                <div
                                    className="absolute -bottom-1 -right-1 w-3 h-3 bg-blue-500 border-2 border-white rounded cursor-nwse-resize z-50"
                                    onMouseDown={(e) => handleResizeStart(e, 'se')}
                                />
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

// Settings Component
const ImageSettings = () => {
    const { actions: { setProp }, src, alt, width, height, mt, mr, mb, ml, align, borderRadius } = useNode((node) => ({
        src: node.data.props.src,
        alt: node.data.props.alt,
        width: node.data.props.width,
        height: node.data.props.height,
        mt: node.data.props.mt,
        mr: node.data.props.mr,
        mb: node.data.props.mb,
        ml: node.data.props.ml,
        align: node.data.props.align,
        borderRadius: node.data.props.borderRadius
    }));

    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            // Check if it's an image file
            if (!file.type.startsWith('image/')) {
                alert('Please select an image file');
                return;
            }

            // Convert file to data URL
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                setProp((props: any) => {
                    props.src = dataUrl;
                    // Auto-fill alt text if empty
                    if (!props.alt) {
                        props.alt = file.name.replace(/\.[^/.]+$/, ""); // Remove extension
                    }
                });
            };
            reader.readAsDataURL(file);
        }
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    return (
        <Accordion variant="light" itemClasses={ITEM_CLASSES} showDivider={false}>
            <AccordionItem key="1" aria-label="content" title="Content">
                <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1">
                        <label className="text-sm text-default-600 font-medium">Upload Image</label>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleFileUpload}
                            className="hidden"
                        />
                        <Button
                            color="primary"
                            variant="flat"
                            size="sm"
                            onPress={handleUploadClick}
                            className="w-full"
                        >
                            Choose Image
                        </Button>
                        {src && (
                            <div className="mt-2 text-xs text-default-500">
                                {src.startsWith('data:') ? 'Image uploaded' : 'Using URL'}
                            </div>
                        )}
                    </div>
                </div>
            </AccordionItem>

            <AccordionItem key="2" aria-label="dimensions" title="Dimensions">
                <SettingSlider
                    label="Width (%)"
                    value={width}
                    onChange={updateProp(setProp, 'width')}
                    minValue={10}
                    maxValue={100}
                    step={5}
                />
                <SettingSlider
                    label="Height (px)"
                    value={height || 200}
                    onChange={updateProp(setProp, 'height')}
                    minValue={50}
                    maxValue={1000}
                    step={10}
                    className="mt-2"
                />
                <SettingSlider
                    label="Border Radius"
                    value={borderRadius}
                    onChange={updateProp(setProp, 'borderRadius')}
                    minValue={0}
                    maxValue={50}
                    step={1}
                    className="mt-2"
                />
            </AccordionItem>

            <AccordionItem key="3" aria-label="alignment" title="Alignment">
                <div className="flex gap-2">
                    {(['left', 'center', 'right'] as const).map((alignment) => (
                        <button
                            key={alignment}
                            onClick={() => setProp((props: any) => props.align = alignment)}
                            className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 ${
                                align === alignment
                                    ? 'bg-primary-500 text-white shadow-md'
                                    : 'bg-default-100 hover:bg-default-200 text-default-700'
                            }`}
                        >
                            {alignment.charAt(0).toUpperCase() + alignment.slice(1)}
                        </button>
                    ))}
                </div>
            </AccordionItem>

            <AccordionItem key="4" aria-label="spacing" title="Spacing">
                <SettingSlider
                    label="Top Margin"
                    value={mt}
                    onChange={updateProp(setProp, 'mt')}
                    minValue={0}
                    maxValue={100}
                    step={1}
                />
                <SettingSlider
                    label="Right Margin"
                    value={mr}
                    onChange={updateProp(setProp, 'mr')}
                    minValue={0}
                    maxValue={100}
                    step={1}
                    className="mt-2"
                />
                <SettingSlider
                    label="Bottom Margin"
                    value={mb}
                    onChange={updateProp(setProp, 'mb')}
                    minValue={0}
                    maxValue={100}
                    step={1}
                    className="mt-2"
                />
                <SettingSlider
                    label="Left Margin"
                    value={ml}
                    onChange={updateProp(setProp, 'ml')}
                    minValue={0}
                    maxValue={100}
                    step={1}
                    className="mt-2"
                />
            </AccordionItem>
        </Accordion>
    );
};

// Craft.js Configuration
Image.craft = {
    props: {
        src: "",
        alt: "Image",
        width: 100,
        height: undefined,
        mt: 0,
        mr: 0,
        mb: 10,
        ml: 0,
        align: "center",
        borderRadius: 0,
        toolbarStyle: "gradient"
    },
    custom: {
        displayName: "Image"
    },
    related: {
        settings: ImageSettings
    },
    rules: {
        canDrop: (targetNode: any) => {
            return targetNode?.data?.type?.craft?.custom?.displayName === 'Page' ||
                targetNode?.data?.custom?.displayName === 'Page' ||
                targetNode?.data?.displayName === 'Page';
        }
    }
};

export default Image;

