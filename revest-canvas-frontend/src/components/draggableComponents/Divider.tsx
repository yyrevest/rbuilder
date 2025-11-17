"use client";

import { useEditor, useNode } from "@craftjs/core";
import { Accordion, AccordionItem } from "@heroui/react";
import React from "react";
import { ToolbarStyleKey } from "../../config/toolbarStyles";
import { SettingSlider, updateProp } from "../../utils/componentUtils";
import { ComponentToolbar } from "../shared/ComponentToolbar";

// Types
interface DividerProps {
    width: number;
    height: number;
    color: string;
    style: "solid" | "dashed" | "dotted";
    mt: number;
    mr: number;
    mb: number;
    ml: number;
    align: "left" | "center" | "right";
    toolbarStyle?: ToolbarStyleKey;
}

// Main Divider Component
const Divider = ({
    width,
    height,
    color,
    style,
    mt,
    mr,
    mb,
    ml,
    align,
    toolbarStyle = "gradient"
}: DividerProps) => {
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

    const alignmentStyles = {
        left: "flex justify-start",
        center: "flex justify-center",
        right: "flex justify-end"
    };

    const borderStyleMap = {
        solid: "solid",
        dashed: "dashed",
        dotted: "dotted"
    };

    return (
        <div
            ref={(ref: HTMLDivElement | null) => { if (ref) connect(ref) }}
            style={{ margin: `${mt}px ${mr}px ${mb}px ${ml}px` }}
            className={`border ${borderClass} border-dashed relative`}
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

            <div className={alignmentStyles[align]}>
                <div
                    style={{
                        width: `${width}%`,
                        height: `${height}px`,
                        borderTop: `${height}px ${borderStyleMap[style]} ${color}`,
                        borderBottom: "none",
                        borderLeft: "none",
                        borderRight: "none",
                        backgroundColor: "transparent",
                        boxSizing: "border-box"
                    }}
                />
            </div>
        </div>
    );
};

// Settings Component
const DividerSettings = () => {
    const { actions: { setProp }, width, height, color, style, mt, mr, mb, ml, align } = useNode((node) => ({
        width: node.data.props.width,
        height: node.data.props.height,
        color: node.data.props.color,
        style: node.data.props.style,
        mt: node.data.props.mt,
        mr: node.data.props.mr,
        mb: node.data.props.mb,
        ml: node.data.props.ml,
        align: node.data.props.align
    }));

    return (
        <Accordion variant="light" itemClasses={{ title: "text-sm text-default-600 font-bold", trigger: "py-3" }} showDivider={false}>
            <AccordionItem key="1" aria-label="style" title="Style">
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
                    value={height}
                    onChange={updateProp(setProp, 'height')}
                    minValue={1}
                    maxValue={10}
                    step={1}
                    className="mt-2"
                />
                <div className="mt-4">
                    <label className="text-sm text-default-600 font-medium mb-2 block">Line Style</label>
                    <div className="flex gap-2">
                        {(["solid", "dashed", "dotted"] as const).map((lineStyle) => (
                            <button
                                key={lineStyle}
                                onClick={() => setProp((props: DividerProps) => props.style = lineStyle)}
                                className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                                    style === lineStyle
                                        ? 'bg-primary-500 text-white shadow-md'
                                        : 'bg-default-100 hover:bg-default-200 text-default-700'
                                }`}
                            >
                                {lineStyle.charAt(0).toUpperCase() + lineStyle.slice(1)}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="mt-4">
                    <label className="text-sm text-default-600 font-medium mb-2 block">Color</label>
                    <input
                        type="color"
                        value={color}
                        onChange={(e) => setProp((props: DividerProps) => props.color = e.target.value)}
                        className="w-full h-10 rounded-lg border border-default-200 cursor-pointer"
                    />
                </div>
            </AccordionItem>

            <AccordionItem key="2" aria-label="alignment" title="Alignment">
                <div className="flex gap-2">
                    {(["left", "center", "right"] as const).map((alignment) => (
                        <button
                            key={alignment}
                            onClick={() => setProp((props: DividerProps) => props.align = alignment)}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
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

            <AccordionItem key="3" aria-label="spacing" title="Spacing">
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
Divider.craft = {
    custom: {
        displayName: "Divider"
    },
    props: {
        width: 100,
        height: 1,
        color: "#cbd5e1",
        style: "solid",
        mt: 10,
        mr: 0,
        mb: 10,
        ml: 0,
        align: "center",
        toolbarStyle: "gradient"
    } as DividerProps,
    related: {
        settings: DividerSettings
    },
    rules: {
        canDrop: (targetNode: any) => {
            return targetNode?.data?.type?.craft?.custom?.displayName === 'Page' ||
                targetNode?.data?.custom?.displayName === 'Page' ||
                targetNode?.data?.displayName === 'Page';
        }
    }
};

export default Divider;

