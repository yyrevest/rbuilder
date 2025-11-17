"use client";

import { useNode } from "@craftjs/core";
import { Accordion, AccordionItem, Button, Input } from "@heroui/react";
import React, { useCallback } from "react";
import { ColorPicker, useColor } from "react-color-palette";
import "react-color-palette/css";
import { RiDeleteBin6Line } from "react-icons/ri";
import { SettingSlider, updateProp } from "../../../utils/componentUtils";
import { Placeholder, TextProps } from "./types";
import { transformPlaceholderText, removePlaceholderFromProps, updatePlaceholderInProps } from "./utils";

const TextSettings = () => {
    const { actions: { setProp }, id, text, fontSize, align, weight, mt, mr, mb, ml, color, placeholders = [] } = useNode((node) => ({
        id: node.id,
        text: node.data.props.text,
        fontSize: node.data.props.fontSize,
        align: node.data.props.align,
        weight: node.data.props.weight,
        mt: node.data.props.mt,
        mr: node.data.props.mr,
        mb: node.data.props.mb,
        ml: node.data.props.ml,
        color: node.data.props.color,
        placeholders: node.data.props.placeholders
    }));

    const [colour, setColour] = useColor(color || "#11181c");

    const handlePlaceholderPropChange = useCallback((pId: string, field: keyof Placeholder, value: string) => {
        setProp((props: TextProps) => {
            // Mutate props directly for Craft.js
            const placeholderIndex = props.placeholders.findIndex(p => p.id === pId);
            if (placeholderIndex !== -1) {
                props.placeholders[placeholderIndex] = {
                    ...props.placeholders[placeholderIndex],
                    [field]: value
                };
                if (field === 'text') {
                    props.placeholders[placeholderIndex].isModified = 
                        props.placeholders[placeholderIndex].isModified || value !== 'new_placeholder';
                }
            }
        });
    }, [setProp]);

    const removePlaceholder = useCallback((idToRemove: string) => {
        setProp((props: TextProps) => {
            // Mutate props directly for Craft.js
            props.placeholders = props.placeholders.filter((p) => p.id !== idToRemove);
            props.text = props.text.replace(new RegExp(`\\$\\{${idToRemove}\\}`, 'g'), '');
        });
    }, [setProp]);

    return (
        <Accordion variant="light" showDivider={false} defaultExpandedKeys={['1']}>
            <AccordionItem key="1" aria-label="text" title="Text">
                <div className="flex flex-col gap-3">
                    <textarea
                        rows={3}
                        value={text}
                        onChange={(e) => setProp((props: TextProps) => props.text = e.target.value)}
                        className="w-full p-2 border rounded"
                        placeholder="Enter text..."
                    />
                    <SettingSlider label="Font Size" value={fontSize} onChange={updateProp(setProp, 'fontSize')} minValue={8} maxValue={72} step={1} />
                    <SettingSlider label="Font Weight" value={weight} onChange={updateProp(setProp, 'weight')} minValue={100} maxValue={900} step={100} />
                </div>
            </AccordionItem>
            <AccordionItem key="5" aria-label="placeholders" title="Placeholders">
                <div className="space-y-3">
                    <div className="text-sm text-gray-600 p-2 bg-gray-50 rounded-lg">
                        <strong>Note:</strong> To add a placeholder, type <code className="bg-gray-200 px-1 rounded">/ph</code> in the editor.
                    </div>
                    {placeholders && placeholders.length > 0 ? (
                        <div className="space-y-2">
                            {placeholders.map((p: Placeholder) => (
                                <div key={p.id} className="border border-gray-200 rounded-lg p-3">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className={`text-sm font-medium truncate ${p.isModified ? 'text-green-600' : 'text-gray-600'}`}>
                                            {p.text}
                                        </span>
                                        <Button size="sm" color="danger" variant="light" onPress={() => removePlaceholder(p.id)}>
                                            <RiDeleteBin6Line />
                                        </Button>
                                    </div>
                                    <Input
                                        size="sm"
                                        label="Placeholder Text"
                                        value={p.text}
                                        onChange={(e) => {
                                            const transformed = transformPlaceholderText(e.target.value);
                                            handlePlaceholderPropChange(p.id, 'text', transformed);
                                        }}
                                        className="mb-2"
                                    />
                                    <Input
                                        size="sm"
                                        label="Prompt Description"
                                        value={p.promptDescription}
                                        onChange={(e) => handlePlaceholderPropChange(p.id, 'promptDescription', e.target.value)}
                                    />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-sm text-gray-500 italic text-center py-2">No placeholders yet.</div>
                    )}
                </div>
            </AccordionItem>
            <AccordionItem key="2" aria-label="spacing" title="Spacing">
                <SettingSlider label="Top Margin" value={mt} onChange={updateProp(setProp, 'mt')} minValue={0} maxValue={100} step={1} />
                <SettingSlider label="Right Margin" value={mr} onChange={updateProp(setProp, 'mr')} minValue={0} maxValue={100} step={1} className="mt-2" />
                <SettingSlider label="Bottom Margin" value={mb} onChange={updateProp(setProp, 'mb')} minValue={0} maxValue={100} step={1} className="mt-2" />
                <SettingSlider label="Left Margin" value={ml} onChange={updateProp(setProp, 'ml')} minValue={0} maxValue={100} step={1} className="mt-2" />
            </AccordionItem>
            <AccordionItem key="3" aria-label="color" title="Color">
                <ColorPicker
                    color={colour}
                    onChange={setColour}
                    onChangeComplete={({ hex }) => setProp((props: TextProps) => props.color = hex)}
                    hideInput={["hsv"]}
                />
            </AccordionItem>
        </Accordion>
    );
};

export default TextSettings;

