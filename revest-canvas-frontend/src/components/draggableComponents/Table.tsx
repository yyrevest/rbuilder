"use client";

import { useEditor, useNode } from "@craftjs/core";
import { Accordion, AccordionItem, Button, Input, useDisclosure } from "@heroui/react";
import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ColorPicker, useColor } from "react-color-palette";
import "react-color-palette/css";
import { FiPlus } from "react-icons/fi";
import { CgClose } from "react-icons/cg";
import { ToolbarStyleKey } from "../../config/toolbarStyles";
import { SettingSlider, updateProp } from "../../utils/componentUtils";
import { getToolbarStyle } from "../../config/toolbarStyles";
import { useScrollbarStyles } from "../../utils/scrollbarStyles";

import { ComponentToolbar } from "../shared/ComponentToolbar";
import { TablePopup } from "../shared/DataSourceManager/DataSourceManager"; // Make sure the path is correct

// Types
type TableRow = Record<string, any>;

interface TableProps {
    title: string;
    columns: string[];
    rows: TableRow[];
    width: number;
    mt: number;
    mr: number;
    mb: number;
    ml: number;
    backgroundColor: string;
    borderColor: string;
    borderWidth: number;
    toolbarStyle?: ToolbarStyleKey;
    tableGroupId?: string; // For grouping split tables together
}

// Constants
const ITEM_CLASSES = {
    title: "text-sm text-default-600 font-bold",
    trigger: "py-3"
} as const;

// Utility function for column key normalization
export const normalizeColumnKey = (key: string): string => {
    return key.toLowerCase().replace(/\s+/g, '_');
};

// DataEditorModal Component
interface DataEditorModalProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    columns: string[];
    rows: any[];
    onSave: (columns: string[], rows: any[]) => void;
    toolbarStyle?: ToolbarStyleKey;
}

const DataEditorModal = ({ isOpen, onOpenChange, columns, rows, onSave, toolbarStyle = "gradient" }: DataEditorModalProps) => {
    useScrollbarStyles();
    const [localColumns, setLocalColumns] = useState<string[]>(columns);
    const [localRows, setLocalRows] = useState<any[]>(rows);
    const [editingCell, setEditingCell] = useState<{ row: number, col: string } | null>(null);
    const [tempValue, setTempValue] = useState('');
    const style = getToolbarStyle(toolbarStyle);

    // Sync local state when props change or modal opens
    React.useEffect(() => {
        if (isOpen) {
            setLocalColumns(columns);
            setLocalRows(rows);
            setEditingCell(null);
            setTempValue('');
        }
    }, [columns, rows, isOpen]);

    const addColumn = () => {
        const newColumnName = `Column ${localColumns.length + 1}`;
        const newColumns = [...localColumns, newColumnName];
        const newRows = localRows.map(row => ({ ...row, [normalizeColumnKey(newColumnName)]: '' }));
        setLocalColumns(newColumns);
        setLocalRows(newRows);
    };

    const removeColumn = (colIndex: number) => {
        const columnToRemove = localColumns[colIndex];
        const colKey = normalizeColumnKey(columnToRemove);
        const newColumns = localColumns.filter((_, index) => index !== colIndex);
        const newRows = localRows.map(row => {
            const newRow = { ...row };
            delete newRow[colKey];
            return newRow;
        });
        setLocalColumns(newColumns);
        setLocalRows(newRows);
    };

    const addRow = () => {
        const newRow: any = {};
        localColumns.forEach(col => { newRow[normalizeColumnKey(col)] = ''; });
        setLocalRows(prev => [...prev, newRow]);
    };

    const removeRow = (rowIndex: number) => {
        setLocalRows(prev => prev.filter((_, index) => index !== rowIndex));
    };

    const updateCell = (rowIndex: number, colKey: string, value: string) => {
        setLocalRows(prev => {
            const next = [...prev];
            next[rowIndex] = { ...next[rowIndex], [colKey]: value };
            return next;
        });
    };

    const updateColumnName = (colIndex: number, newName: string) => {
        const oldName = localColumns[colIndex];
        const oldKey = normalizeColumnKey(oldName);
        const newKey = normalizeColumnKey(newName);
        const newColumns = [...localColumns];
        newColumns[colIndex] = newName;
        const newRows = localRows.map(row => {
            const newRow = { ...row };
            if (oldKey !== newKey) {
                newRow[newKey] = newRow[oldKey];
                delete newRow[oldKey];
            }
            return newRow;
        });
        setLocalColumns(newColumns);
        setLocalRows(newRows);
    };

    const handleSaveChanges = () => {
        onSave(localColumns, localRows);
        onOpenChange(false);
    };

    const handleClose = () => {
        onOpenChange(false);
    };

    if (!isOpen) return null;

    const modalContent = (
        <div 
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
            onClick={handleClose}
        >
            <div 
                style={{
                    background: style.background,
                    color: style.textColor,
                    borderRadius: '12px',
                    boxShadow: style.shadow,
                    border: `1px solid ${style.borderColor}`,
                    width: '90%',
                    maxWidth: '1200px',
                    maxHeight: '90vh',
                    position: 'relative',
                    zIndex: 100000,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden'
                }} 
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderBottom: `1px solid ${style.borderColor}`,
                    padding: '1.5rem',
                }}>
                    <div>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, color: style.textColor }}>Edit Table Data</h2>
                        <p style={{ fontSize: '0.875rem', margin: '0.5rem 0 0 0', color: 'rgba(255, 255, 255, 0.7)' }}>
                            Click cells to edit, use buttons to add/remove rows and columns
                        </p>
                    </div>
                    <button 
                        onClick={handleClose} 
                        style={{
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
                        }}
                    >
                        <CgClose />
                    </button>
                </div>

                {/* Body */}
                <div style={{
                    padding: '1.5rem',
                    overflow: 'auto',
                    flex: 1,
                    minHeight: 0,
                }} className="revest-scrollbar">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ fontSize: '0.875rem', color: style.textColor }}>
                                {localColumns.length} columns × {localRows.length} rows
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <Button size="sm" color="primary" onPress={addColumn}>+ Add Column</Button>
                                <Button size="sm" color="primary" onPress={addRow}>+ Add Row</Button>
                            </div>
                        </div>

                        <div style={{ overflow: 'auto', maxHeight: '500px', border: `1px solid ${style.borderColor}`, borderRadius: '8px' }} className="revest-scrollbar">
                            <table style={{ width: '100%', fontSize: '0.875rem', borderCollapse: 'collapse' }}>
                                <thead style={{ 
                                    position: 'sticky', 
                                    top: 0, 
                                    zIndex: 10, 
                                    background: 'rgba(255, 255, 255, 0.1)',
                                    backdropFilter: 'blur(8px)'
                                }}>
                                    <tr>
                                        <th style={{ padding: '0.5rem', borderBottom: `1px solid ${style.borderColor}`, textAlign: 'center', width: '40px', position: 'sticky', top: 0 }}>#</th>
                                        {localColumns.map((col, colIndex) => (
                                            <th key={colIndex} style={{ padding: '0.5rem', borderBottom: `1px solid ${style.borderColor}`, minWidth: '150px', position: 'sticky', top: 0 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.25rem' }}>
                                                    <Input
                                                        size="sm"
                                                        value={col}
                                                        onValueChange={(value) => updateColumnName(colIndex, value)}
                                                        classNames={{ 
                                                            input: "text-xs font-semibold", 
                                                            inputWrapper: "h-8 min-h-unit-8",
                                                            base: "flex-1"
                                                        }}
                                                        style={{ flex: 1 }}
                                                    />
                                                    <Button 
                                                        size="sm" 
                                                        color="danger" 
                                                        variant="light" 
                                                        isIconOnly 
                                                        onPress={() => removeColumn(colIndex)} 
                                                        className="min-w-unit-7 w-unit-7 h-unit-7"
                                                    >
                                                        ×
                                                    </Button>
                                                </div>
                                            </th>
                                        ))}
                                        <th style={{ padding: '0.5rem 16px 0.5rem 0.5rem', borderBottom: `1px solid ${style.borderColor}`, width: '40px', position: 'sticky', top: 0 }}></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {localRows.map((row, rowIndex) => (
                                        <tr key={rowIndex} style={{ borderBottom: `1px solid ${style.borderColor}` }}>
                                            <td style={{ padding: '0.5rem', textAlign: 'center', fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.6)' }}>
                                                {rowIndex + 1}
                                            </td>
                                            {localColumns.map((col, colIndex) => {
                                                const colKey = normalizeColumnKey(col);
                                                const isEditing = editingCell?.row === rowIndex && editingCell?.col === colKey;
                                                return (
                                                    <td key={colIndex} style={{ padding: '0.5rem' }}>
                                                        {isEditing ? (
                                                            <Input
                                                                size="sm"
                                                                value={tempValue}
                                                                onValueChange={setTempValue}
                                                                onBlur={() => { updateCell(rowIndex, colKey, tempValue); setEditingCell(null); }}
                                                                onKeyDown={(e) => {
                                                                    if (e.key === 'Enter') { updateCell(rowIndex, colKey, tempValue); setEditingCell(null); }
                                                                    if (e.key === 'Escape') { setEditingCell(null); }
                                                                }}
                                                                autoFocus
                                                                classNames={{ input: "text-sm", inputWrapper: "h-8 min-h-unit-8" }}
                                                            />
                                                        ) : (
                                                            <div
                                                                style={{
                                                                    padding: '0.25rem 0.5rem',
                                                                    minHeight: '32px',
                                                                    cursor: 'pointer',
                                                                    borderRadius: '4px',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    color: row[colKey] ? style.textColor : 'rgba(255, 255, 255, 0.4)',
                                                                    fontStyle: !row[colKey] ? 'italic' : 'normal'
                                                                }}
                                                                onClick={() => { setEditingCell({ row: rowIndex, col: colKey }); setTempValue(row[colKey] || ''); }}
                                                                onMouseEnter={(e) => {
                                                                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                                                                }}
                                                                onMouseLeave={(e) => {
                                                                    e.currentTarget.style.backgroundColor = 'transparent';
                                                                }}
                                                            >
                                                                {row[colKey] || 'Empty'}
                                                            </div>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                            <td style={{ padding: '0.5rem' }}>
                                                <Button 
                                                    size="sm" 
                                                    color="danger" 
                                                    variant="light" 
                                                    isIconOnly 
                                                    onPress={() => removeRow(rowIndex)} 
                                                    className="min-w-unit-7 w-unit-7 h-unit-7"
                                                >
                                                    ×
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div style={{ fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.6)' }}>
                            <p style={{ margin: '0 0 0.5rem 0' }}>💡 Tips:</p>
                            <ul style={{ margin: 0, paddingLeft: '1.25rem', listStyle: 'disc' }}>
                                <li>Click any cell to edit its content</li>
                                <li>Press Enter to save, Escape to cancel</li>
                                <li>Click column names to rename them</li>
                                <li>Use × buttons to delete rows or columns</li>
                            </ul>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: '0.5rem',
                    padding: '1rem 1.5rem',
                    borderTop: `1px solid ${style.borderColor}`,
                }}>
                    <Button color="danger" variant="light" onPress={handleClose}>Cancel</Button>
                    <Button color="primary" onPress={handleSaveChanges}>Save Changes</Button>
                </div>
            </div>
        </div>
    );

    // Render to document body using portal to ensure it's above everything
    if (typeof window !== 'undefined') {
        return createPortal(modalContent, document.body);
    }
    
    return null;
};

// Main Table Component
const Table = ({
    title,
    columns,
    rows,
    width,
    mt,
    mr,
    mb,
    ml,
    backgroundColor,
    borderColor,
    borderWidth,
    toolbarStyle = "gradient"
}: TableProps) => {
    const { actions, query } = useEditor();
    // Use useEditor to subscribe to selection changes to ensure re-renders
    const { selected } = useEditor((state) => ({
        selected: state.events.selected,
    }));

    const { connectors: { connect, drag }, id, name, customName, isHovered, nodeIsSelected } = useNode((node) => ({
        id: node.id,
        name: node.data.name,
        customName: node.data.custom.displayName,
        isHovered: node.events.hovered,
        nodeIsSelected: node.events.selected
    }));

    // Check both node.events.selected and the global selection Set
    const isSelected = useMemo(() => {
        return nodeIsSelected || selected.has(id);
    }, [nodeIsSelected, selected, id]);

    const [isPopupOpen, setIsPopupOpen] = useState(false);
    const { isOpen: isEditorModalOpen, onOpen: onEditorModalOpen, onOpenChange: onEditorModalOpenChange } = useDisclosure();

    const isActive = isHovered || isSelected;
    const borderClass = isActive ? "border-primary-400" : "border-transparent";
    const displayName = customName === "<br>" ? "" : customName === "" ? name : customName;

    // Handler to add a new row
    const handleAddRow = () => {
        actions.setProp(id, (props: any) => {
            const newRow: Record<string, any> = {};
            columns.forEach(col => {
                newRow[normalizeColumnKey(col)] = '';
            });
            props.rows = [...(props.rows || []), newRow];
        });
    };

    const handleDataFiltered = (data: { columns: string[]; rows: TableRow[]; groupByColumn?: string | null }) => {
        // Here you can handle the data coming from the popup
        // For example, update the table's props
        // Note: groupByColumn is provided for charts, but tables don't need it
        actions.setProp(id, (props: TableProps) => {
            props.columns = data.columns;
            props.rows = data.rows;
        });
    };

    const handleEditorSave = (newColumns: string[], newRows: any[]) => {
        actions.setProp(id, (props: TableProps) => {
            props.columns = newColumns;
            props.rows = newRows;
        });
    };


    return (
        <div
            ref={(ref: HTMLDivElement | null) => { if (ref) connect(ref) }}
            data-id={id}
            suppressHydrationWarning
            style={{
                margin: `${mt}px ${mr}px ${mb}px ${ml}px`,
                width: `${width}%`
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
                extraActions={
                    <>
                        <span
                            className="p-1 rounded cursor-pointer transition-colors duration-150 hover:bg-white/20"
                            style={{ backgroundColor: "rgba(255, 255, 255, 0.1)" }}
                            title="Add Row"
                            onClick={handleAddRow}
                        >
                            <FiPlus className="text-xs" />
                        </span>
                        <span
                            className="px-2 py-1 rounded cursor-pointer transition-colors duration-150 hover:bg-white/20 text-xs"
                            style={{ backgroundColor: "rgba(255, 255, 255, 0.1)" }}
                            title="Fill table from data source"
                            onClick={() => setIsPopupOpen(true)}
                        >
                            Fill table
                        </span>
                    </>
                }
            />
            <TablePopup
                isOpen={isPopupOpen}
                onClose={() => setIsPopupOpen(false)}
                toolbarStyle={toolbarStyle}
                onDataFiltered={handleDataFiltered}
            />
            <DataEditorModal
                isOpen={isEditorModalOpen}
                onOpenChange={onEditorModalOpenChange}
                columns={columns}
                rows={rows}
                onSave={handleEditorSave}
                toolbarStyle={toolbarStyle}
            />

            <div
                style={{
                    backgroundColor,
                    borderColor,
                    borderWidth: `${borderWidth}px`,
                    borderStyle: 'solid',
                    borderRadius: '8px',
                    overflow: 'hidden'
                }}
            >
                {/* Table Title */}
                {title && (
                    <div 
                        className="px-4 py-3 border-b" 
                        style={{ 
                            borderColor,
                            background: 'linear-gradient(to right, rgb(248, 250, 252), rgb(241, 245, 249))'
                        }}
                    >
                        <h3 className="text-sm font-semibold" style={{ color: 'rgb(30, 41, 59)' }}>{title}</h3>
                    </div>
                )}

                {/* Table Content */}
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead style={{ background: 'linear-gradient(to right, rgb(241, 245, 249), rgb(226, 232, 240))' }}>
                            <tr>
                                {columns.map((col, idx) => (
                                    <th
                                        key={idx}
                                        className="px-4 py-3 text-left text-sm font-semibold border-b"
                                        style={{ 
                                            borderColor,
                                            color: 'rgb(51, 65, 85)'
                                        }}
                                    >
                                        {col}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length > 0 ? (
                                rows.map((row, rowIdx) => (
                                    <tr 
                                        key={rowIdx} 
                                        className="transition-colors duration-200"
                                        style={{
                                            backgroundColor: 'transparent'
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.backgroundColor = 'rgb(248, 250, 252)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.backgroundColor = 'transparent';
                                        }}
                                    >
                                        {columns.map((col, colIdx) => {
                                            const colKey = normalizeColumnKey(col);
                                            return (
                                                <td
                                                    key={colIdx}
                                                    className="px-4 py-3 text-sm border-b"
                                                    style={{ 
                                                        borderColor: 'rgb(241, 245, 249)',
                                                        color: 'rgb(71, 85, 105)'
                                                    }}
                                                >
                                                    {row[colKey] ?? '-'}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-4 py-8 text-center text-sm"
                                        style={{
                                            color: 'rgb(148, 163, 184)',
                                            backgroundColor: 'rgb(248, 250, 252)'
                                        }}
                                    >
                                        No data available. Click "Edit Data" to add rows.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

// Settings Component
const TableSettings = () => {
    const { actions: { setProp }, title, columns, rows, width, mt, mr, mb, ml, backgroundColor, borderColor, borderWidth, toolbarStyle } = useNode((node) => ({
        title: node.data.props.title,
        columns: node.data.props.columns,
        rows: node.data.props.rows,
        width: node.data.props.width,
        mt: node.data.props.mt,
        mr: node.data.props.mr,
        mb: node.data.props.mb,
        ml: node.data.props.ml,
        backgroundColor: node.data.props.backgroundColor,
        borderColor: node.data.props.borderColor,
        borderWidth: node.data.props.borderWidth,
        toolbarStyle: node.data.props.toolbarStyle
    }));

    const [bgColor, setBgColor] = useColor(backgroundColor || "#ffffff");
    const [brColor, setBrColor] = useColor(borderColor || "#e5e7eb");
    const { isOpen: isEditorModalOpen, onOpen: onEditorModalOpen, onOpenChange: onEditorModalOpenChange } = useDisclosure();

    const handleEditorSave = (newColumns: string[], newRows: any[]) => {
        setProp((props: TableProps) => {
            props.columns = newColumns;
            props.rows = newRows;
        });
    };

    return (
        <>
            <Accordion variant="light" itemClasses={ITEM_CLASSES} showDivider={false}>
                <AccordionItem key="1" aria-label="content" title="Content">
                    <div className="flex flex-col gap-3">
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setProp((props: TableProps) => props.title = e.target.value)}
                            className="w-full p-2 border rounded"
                            placeholder="Enter table title..."
                        />
                        <Button 
                            color="primary" 
                            variant="flat" 
                            onPress={onEditorModalOpen}
                            className="w-full"
                        >
                            Open Manual Editor
                        </Button>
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
                        label="Border Width"
                        value={borderWidth}
                        onChange={updateProp(setProp, 'borderWidth')}
                        minValue={0}
                        maxValue={10}
                        step={1}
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
                        className="mt-2"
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

                <AccordionItem key="4" aria-label="colors" title="Colors">
                    <div className="space-y-4">
                        <div>
                            <p className="text-sm text-default-600 mb-2">Background Color</p>
                            <ColorPicker
                                color={bgColor}
                                onChange={setBgColor}
                                onChangeComplete={({ hex }) => {
                                    setProp((props: TableProps) => props.backgroundColor = hex);
                                }}
                                hideInput={["hsv"]}
                            />
                        </div>
                        <div>
                            <p className="text-sm text-default-600 mb-2">Border Color</p>
                            <ColorPicker
                                color={brColor}
                                onChange={setBrColor}
                                onChangeComplete={({ hex }) => {
                                    setProp((props: TableProps) => props.borderColor = hex);
                                }}
                                hideInput={["hsv"]}
                            />
                        </div>
                    </div>
                </AccordionItem>
            </Accordion>
            <DataEditorModal
                isOpen={isEditorModalOpen}
                onOpenChange={onEditorModalOpenChange}
                columns={columns}
                rows={rows}
                onSave={handleEditorSave}
                toolbarStyle={toolbarStyle}
            />
        </>
    );
};

// Craft.js Configuration
Table.craft = {
    props: {
        title: "Sample Table",
        columns: ["Name", "Age", "City"],
        rows: [
            { "name": "John Doe", "age": 30, "city": "New York" },
            { "name": "Jane Smith", "age": 25, "city": "Los Angeles" },
            { "name": "Bob Johnson", "age": 35, "city": "Chicago" }
        ],
        width: 100,
        mt: 0,
        mr: 0,
        mb: 10,
        ml: 0,
        backgroundColor: "#f8fafc",
        borderColor: "#cbd5e1",
        borderWidth: 1,
        toolbarStyle: "gradient"
    },
    custom: {
        displayName: "Table"
    },
    related: {
        settings: TableSettings
    },
    rules: {
        canDrop: (targetNode: any) => {
            return targetNode?.data?.type?.craft?.custom?.displayName === 'Page' ||
                targetNode?.data?.custom?.displayName === 'Page' ||
                targetNode?.data?.displayName === 'Page';
        }
    }
};

export default Table;
