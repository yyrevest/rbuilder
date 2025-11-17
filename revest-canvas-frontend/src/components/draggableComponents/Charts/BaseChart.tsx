"use client";

import { useEditor, useNode } from "@craftjs/core";
import { Accordion, AccordionItem, Button, Input } from "@heroui/react";
import React, { useEffect, useRef, useState } from "react";
import { FaRobot } from "react-icons/fa";
import { getToolbarStyle, ToolbarStyleKey } from "../../../config/toolbarStyles";
import { SettingSlider, updateProp } from "../../../utils/componentUtils";
import AskAgentOverlay from "../../shared/AskAgentOverlay";
import { ComponentToolbar } from "../../shared/ComponentToolbar";
import { TablePopup } from "../../shared/DataSourceManager/DataSourceManager";
import { SummarizationStage } from "../../shared/DataSourceManager/types";

// Types
interface ChartData {
    labels: string[];
    datasets: {
        label: string;
        data: number[];
        backgroundColor?: string | string[];
        borderColor?: string | string[];
        borderWidth?: number;
        pointBackgroundColor?: string;
        pointBorderColor?: string;
        pointBorderWidth?: number;
        pointRadius?: number;
        tension?: number;
    }[];
}

interface BaseChartProps {
    data: ChartData;
    width: number;
    height: number;
    mt: number;
    mr: number;
    mb: number;
    ml: number;
    backgroundColor: string;
    borderColor: string;
    toolbarStyle?: ToolbarStyleKey;
}

// Constants
const ITEM_CLASSES = {
    title: "text-sm text-default-600 font-bold",
    trigger: "py-3"
} as const;

// Base Chart Component
const BaseChart = ({
    data,
    width,
    height,
    mt,
    mr,
    mb,
    ml,
    backgroundColor,
    borderColor,
    toolbarStyle = "gradient",
    children
}: BaseChartProps & { children: React.ReactNode }) => {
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

    // Overlay state/control
    const [showAskAgent, setShowAskAgent] = useState(false);
    const [askValue, setAskValue] = useState("");
    const askAgentTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const [isPopupOpen, setIsPopupOpen] = useState(false);

    useEffect(() => {
        setShowAskAgent(true);
        askAgentTimeoutRef.current = setTimeout(() => setShowAskAgent(false), 5000);
        return () => {
            if (askAgentTimeoutRef.current) clearTimeout(askAgentTimeoutRef.current);
        };
    }, [id]);

    const onSend = () => {
        // Optionally send to agent here
        setShowAskAgent(false);
        setAskValue("");
        if (askAgentTimeoutRef.current) clearTimeout(askAgentTimeoutRef.current);
    };

    const onClose = (e: React.MouseEvent) => {
        e.stopPropagation();
        setShowAskAgent(false);
        if (askAgentTimeoutRef.current) clearTimeout(askAgentTimeoutRef.current);
    };

    const onChartContainerClick = () => {
        setShowAskAgent(false);
        if (askAgentTimeoutRef.current) clearTimeout(askAgentTimeoutRef.current);
    };

    const style = getToolbarStyle("gradient");

    return (
        <div
            ref={(ref: HTMLDivElement | null) => { if (ref) connect(ref) }}
            style={{
                margin: `${mt}px ${mr}px ${mb}px ${ml}px`,
                width: `${width}%`
            }}
            className={`relative border ${borderClass} border-dashed`}
            onClick={() => setShowAskAgent(false)}
        >
            <AskAgentOverlay
                show={showAskAgent}
                defaultValue={askValue}
                onSend={() => onSend()}
                onClose={(e?: any) => onClose(e as any)}
                styleKey={toolbarStyle}
                topOffsetPx={-48}
                minWidthPx={260}
            />
            <ComponentToolbar
                displayName={displayName}
                isActive={isActive}
                toolbarStyle={toolbarStyle}
                onMove={(ref: HTMLSpanElement | null) => { if (ref) drag(ref) }}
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
                extraActions={
                    <>
                        <span
                            className="px-2 py-1 rounded cursor-pointer transition-colors duration-150 hover:bg-white/20 text-xs"
                            style={{ backgroundColor: "rgba(255, 255, 255, 0.1)" }}
                            title="Fill chart from data source"
                            onClick={() => setIsPopupOpen(true)}
                        >
                            Fill chart
                        </span>
                        <span
                            className="p-1 rounded cursor-pointer transition-colors duration-150 hover:bg-white/20"
                            style={{ backgroundColor: "rgba(255, 255, 255, 0.1)" }}
                            title="Ask agent"
                            onClick={(e) => { e.stopPropagation(); setShowAskAgent(true); }}
                        >
                            <FaRobot className="text-xs" />
                        </span>
                    </>
                }
            />

            <TablePopup
                isOpen={isPopupOpen}
                onClose={() => setIsPopupOpen(false)}
                toolbarStyle={toolbarStyle}
                onDataFiltered={(data) => {
                    // Transform table data to chart format
                    // data.groupByColumn contains the actual selected group by column name
                    // data.columns = ['Column1', 'Column2', ...]
                    // data.rows = [{ 'column1': 'value1', 'column2': 10, ... }, ...]
                    
                    console.log('=== Chart Data Transformation Debug ===');
                    console.log('Received data:', data);
                    console.log('Columns:', data.columns);
                    console.log('Group by column (from stages):', data.groupByColumn);
                    console.log('Rows count:', data.rows?.length);
                    console.log('First row:', data.rows?.[0]);
                    console.log('All row keys:', data.rows?.[0] ? Object.keys(data.rows[0]) : []);
                    
                    if (!data.columns || data.columns.length === 0 || !data.rows || data.rows.length === 0) {
                        console.log('Early return: Missing columns or rows');
                        return;
                    }

                    const labels: string[] = [];
                    const datasets: { label: string; data: number[] }[] = [];

                    // Use the groupByColumn from the summarization stage
                    let groupByColumn = data.groupByColumn;
                    let groupByColumnIndex = -1;
                    let groupByKey = '';

                    if (groupByColumn) {
                        // Find the index of the group by column in the columns array
                        groupByColumnIndex = data.columns.findIndex(col => col === groupByColumn);
                        
                        if (groupByColumnIndex === -1) {
                            // Try case-insensitive match
                            groupByColumnIndex = data.columns.findIndex(col => 
                                col.toLowerCase().trim() === groupByColumn!.toLowerCase().trim()
                            );
                        }
                        
                        if (groupByColumnIndex >= 0) {
                            groupByColumn = data.columns[groupByColumnIndex];
                            groupByKey = groupByColumn.toLowerCase().replace(/\s+/g, '_');
                            console.log('Found group by column at index:', groupByColumnIndex);
                        } else {
                            console.warn('Group by column not found in columns array:', groupByColumn);
                            console.log('Available columns:', data.columns);
                            // Fallback: use first column
                            groupByColumnIndex = 0;
                            groupByColumn = data.columns[0];
                            groupByKey = groupByColumn.toLowerCase().replace(/\s+/g, '_');
                        }
                    } else {
                        // No group by column specified, use first column as fallback
                        console.warn('No group by column specified, using first column as fallback');
                        groupByColumnIndex = 0;
                        groupByColumn = data.columns[0];
                        groupByKey = groupByColumn.toLowerCase().replace(/\s+/g, '_');
                    }

                    console.log('Group by column (selected):', groupByColumn);
                    console.log('Group by column index:', groupByColumnIndex);
                    console.log('Group by key (normalized):', groupByKey);
                    console.log('Available keys in rows:', data.rows[0] ? Object.keys(data.rows[0]) : []);
                    
                    data.rows.forEach((row: any, index: number) => {
                        console.log(`Row ${index}:`, row);
                        console.log(`Row ${index} - Looking for key:`, groupByKey);
                        console.log(`Row ${index} - Value for ${groupByKey}:`, row[groupByKey]);
                        console.log(`Row ${index} - All keys in row:`, Object.keys(row));
                        
                        // Try exact match first
                        let labelValue = row[groupByKey];
                        
                        // If not found, try case-insensitive search
                        if (labelValue === undefined || labelValue === null) {
                            const matchingKey = Object.keys(row).find(key => 
                                key.toLowerCase().replace(/\s+/g, '_') === groupByKey
                            );
                            if (matchingKey) {
                                labelValue = row[matchingKey];
                                console.log(`Row ${index} - Found match with key:`, matchingKey, 'Value:', labelValue);
                            }
                        }
                        
                        labels.push(labelValue !== undefined && labelValue !== null ? String(labelValue) : '');
                    });

                    console.log('Extracted labels:', labels);

                    // Extract datasets from aggregation columns (all columns except the group by)
                    for (let i = 0; i < data.columns.length; i++) {
                        if (i === groupByColumnIndex) continue; // Skip the group by column
                        const columnName = data.columns[i];
                        const columnKey = columnName.toLowerCase().replace(/\s+/g, '_');
                        const values: number[] = [];

                        console.log(`Processing dataset column ${i}:`, columnName, 'Key:', columnKey);

                        data.rows.forEach((row: any, rowIndex: number) => {
                            let value = row[columnKey];
                            
                            // If not found, try case-insensitive search
                            if (value === undefined || value === null) {
                                const matchingKey = Object.keys(row).find(key => 
                                    key.toLowerCase().replace(/\s+/g, '_') === columnKey
                                );
                                if (matchingKey) {
                                    value = row[matchingKey];
                                }
                            }
                            
                            // Try to parse as number, default to 0 if not numeric
                            const numValue = typeof value === 'number' ? value : (value ? parseFloat(String(value)) : 0);
                            values.push(isNaN(numValue) ? 0 : numValue);
                            
                            if (rowIndex < 3) { // Log first 3 values
                                console.log(`  Row ${rowIndex} - Value:`, value, 'Parsed:', numValue);
                            }
                        });

                        datasets.push({
                            label: columnName,
                            data: values
                        });
                        
                        console.log(`Dataset ${i} created:`, { label: columnName, dataLength: values.length, firstValues: values.slice(0, 3) });
                    }

                    // If no datasets were created (only one column), create a default dataset
                    if (datasets.length === 0) {
                        datasets.push({
                            label: 'Value',
                            data: labels.map(() => 0)
                        });
                        console.log('No datasets found, created default dataset');
                    }

                    console.log('Final chart data structure:', {
                        labelsCount: labels.length,
                        datasetsCount: datasets.length,
                        labels: labels.slice(0, 5), // First 5 labels
                        datasets: datasets.map(d => ({ label: d.label, dataLength: d.data.length, firstValues: d.data.slice(0, 3) }))
                    });

                    // Update the chart data
                    actions.setProp(id, (props: any) => {
                        props.data = {
                            labels: labels,
                            datasets: datasets
                        };
                    });
                    
                    console.log('Chart data updated via setProp');
                    console.log('=== End Debug ===');
                }}
                validateStages={(stages: SummarizationStage[]) => {
                    // Validation: Last stage should be summarize and group by should be selected
                    if (stages.length === 0) {
                        return false; // Need at least one stage
                    }
                    const lastStage = stages[stages.length - 1];
                    // Check if last stage has functions (summarize) and groupByColumn is selected
                    return lastStage.functions.length > 0 && lastStage.groupByColumn !== null;
                }}
                title="Chart Settings"
            />

            {/* Chart Content */}
            <div style={{ height: `${height}px` }}>
                {children}
            </div>
        </div>
    );
};

// Base Chart Settings Component
const BaseChartSettings = ({ chartType }: { chartType: string }) => {
    const { actions: { setProp }, data, width, height, mt, mr, mb, ml } = useNode((node) => ({
        data: node.data.props.data,
        width: node.data.props.width,
        height: node.data.props.height,
        mt: node.data.props.mt,
        mr: node.data.props.mr,
        mb: node.data.props.mb,
        ml: node.data.props.ml
    }));

    const addDataPoint = () => {
        const newLabel = `Data ${(data.labels.length + 1)}`;
        const newValue = Math.floor(Math.random() * 100) + 1;

        setProp((props: any) => {
            const newData = { ...props.data };
            newData.labels.push(newLabel);
            newData.datasets.forEach((dataset: any) => {
                dataset.data.push(newValue);
            });
            props.data = newData;
        });
    };

    const removeDataPoint = (index: number) => {
        setProp((props: any) => {
            const newData = { ...props.data };
            newData.labels.splice(index, 1);
            newData.datasets.forEach((dataset: any) => {
                dataset.data.splice(index, 1);
            });
            props.data = newData;
        });
    };

    const updateDataPoint = (index: number, field: 'label' | 'value', value: string | number) => {
        setProp((props: any) => {
            const newData = { ...props.data };
            if (field === 'label') {
                newData.labels[index] = value as string;
            } else {
                newData.datasets.forEach((dataset: any) => {
                    dataset.data[index] = value as number;
                });
            }
            props.data = newData;
        });
    };

    return (
        <>
            <Accordion variant="light" itemClasses={ITEM_CLASSES} showDivider={false}>
                <AccordionItem key="1" aria-label="content" title="Content">
                    <div className="flex flex-col gap-3">
                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-default-600">Data Points</span>
                                <Button
                                    size="sm"
                                    color="primary"
                                    variant="flat"
                                    onPress={addDataPoint}
                                >
                                    + Add Point
                                </Button>
                            </div>

                            <div className="space-y-2 max-h-40 overflow-y-auto">
                                {data.labels.map((label: string, index: number) => (
                                    <div key={index} className="flex gap-2 items-center">
                                        <Input
                                            size="sm"
                                            value={label}
                                            onChange={(e) => updateDataPoint(index, 'label', e.target.value)}
                                            placeholder="Label"
                                            className="flex-1"
                                        />
                                        <Input
                                            size="sm"
                                            type="number"
                                            value={data.datasets[0]?.data[index] || 0}
                                            onChange={(e) => updateDataPoint(index, 'value', parseFloat(e.target.value) || 0)}
                                            placeholder="Value"
                                            className="w-20"
                                        />
                                        <Button
                                            size="sm"
                                            color="danger"
                                            variant="light"
                                            isIconOnly
                                            onPress={() => removeDataPoint(index)}
                                        >
                                            ×
                                        </Button>
                                    </div>
                                ))}
                            </div>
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
                        value={height}
                        onChange={updateProp(setProp, 'height')}
                        minValue={200}
                        maxValue={800}
                        step={10}
                    />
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
        </>
    );
};

export { BaseChart, BaseChartSettings, type BaseChartProps, type ChartData };
