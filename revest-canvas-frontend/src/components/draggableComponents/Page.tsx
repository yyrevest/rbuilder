"use client";

import { Element, useEditor, useNode } from "@craftjs/core";
import { Accordion, AccordionItem } from "@heroui/react";
import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { ColorPicker, useColor } from "react-color-palette";
import "react-color-palette/css";
import { getToolbarStyleKeys, ToolbarStyleKey } from "../../config/toolbarStyles";
import { usePageEvents, usePagePosition } from "../../hooks/usePageEvents";
import { usePageNumber } from "../../hooks/usePageNumber";
import { SettingSlider, updateProp } from "../../utils/componentUtils";
import { ComponentToolbar } from "../shared/ComponentToolbar";
import Table from "./Table";

// Constants
const SLIDER_CLASSES = {
    labelWrapper: "mb-1",
    label: "text-default-600",
    value: "text-default-600"
} as const;

const ITEM_CLASSES = {
    title: "text-sm text-default-600 font-bold",
    trigger: "py-3"
} as const;

const PAGE_SIZES = {
    A4: { width: 794, height: 1123 },
    Letter: { width: 612, height: 792 },
    A5: { width: 595, height: 842 }
} as const;

const SLIDER_CONFIGS = {
    width: { min: 400, max: 1200, step: 10 },
    height: { min: 500, max: 1600, step: 10 },
    padding: { min: 0, max: 100, step: 1 }
} as const;

// Types
interface PageProps {
    children?: React.ReactNode
    pt: number
    pr: number
    pb: number
    pl: number
    backgroundColor: string
    pageWidth: number
    pageHeight: number
    pageNumber: number
    toolbarStyle?: ToolbarStyleKey
}

interface PageSizeButtonProps {
    label: string
    width: number
    height: number
    currentWidth: number
    currentHeight: number
    onClick: () => void
}

// Reusable Components
const PageSizeButton = ({ label, width, height, currentWidth, currentHeight, onClick }: PageSizeButtonProps) => {
    const isSelected = currentWidth === width && currentHeight === height
    const baseClasses = "text-xs px-2 py-1 rounded transition-colors"
    const buttonClasses = isSelected
        ? `${baseClasses} bg-primary-500 text-white`
        : `${baseClasses} bg-default-100 hover:bg-default-200`

    return (
        <button className={buttonClasses} onClick={onClick}>
            {label}
        </button>
    )
}

// Utility Functions
const updatePageSize = (setProp: any, width: number, height: number) => () => {
    setProp((props: any) => {
        props.pageWidth = width
        props.pageHeight = height
    })
}

const isPageComponent = (node: any) => {
    return node?.data?.custom?.displayName === 'Page' ||
        node?.data?.displayName === 'Page' ||
        node?.data?.name === 'Page' ||
        node?.type?.craft?.custom?.displayName === 'Page'
}

const isTableComponent = (node: any) => {
    return node?.data?.custom?.displayName === 'Table' ||
        node?.data?.displayName === 'Table' ||
        node?.data?.name === 'Table' ||
        node?.type?.craft?.custom?.displayName === 'Table'
}

// Default page props for new pages
const DEFAULT_PAGE_PROPS = {
    backgroundColor: "#fff",
    pt: 20,
    pr: 20,
    pb: 20,
    pl: 20,
    pageWidth: 794,
    pageHeight: 1123,
    toolbarStyle: "gradient"
} as const;

const Page = ({
    children,
    pt,
    pr,
    pb,
    pl,
    backgroundColor = "#ffffff",
    pageWidth,
    pageHeight,
    pageNumber,
    toolbarStyle = "gradient"
}: PageProps) => {
    const { actions, query } = useEditor()
    const editor = useEditor()
    const { connectors: { connect, drag }, id, name, customName, isHovered, isSelected } = useNode((node) => ({
        id: node.id,
        name: node.data.name,
        customName: node.data.custom.displayName,
        isHovered: node.events.hovered,
        isSelected: node.events.selected
    }))

    // Ref for content div
    const contentRef = useRef<HTMLDivElement>(null);

    // Track previous child IDs to detect changes (though now we trigger on overflow regardless)
    const prevChildrenRef = useRef<string[]>([]);

    // Track which tables have been split to prevent multiple splits
    const splitTablesRef = useRef<Set<string>>(new Set());

    // Get current child nodes
    const { childNodes } = useEditor((state) => ({
        childNodes: state.nodes[id]?.data.nodes || [],
    }));

    // Dynamic page number
    const dynamicPageNumber = usePageNumber(id);

    // Memoized values
    const calculatedPageNumber = useMemo(() => dynamicPageNumber || pageNumber || 1, [dynamicPageNumber, pageNumber]);
    const isActive = useMemo(() => isHovered || isSelected, [isHovered, isSelected]);
    const borderClass = useMemo(() => isActive ? "border-primary-400" : "border-transparent", [isActive]);
    const displayName = useMemo(() => customName === "<br>" ? "" : customName === "" ? name : customName, [customName, name]);

    // Handle page events (keep existing)
    const handlePageChange = useCallback((pageData: any) => { }, []);
    const handlePositionChange = useCallback((position: { x: number; y: number }) => { }, []);
    usePageEvents(handlePageChange);
    usePagePosition(handlePositionChange);

    // Overflow detection and reflow
    useLayoutEffect(() => {
        if (!contentRef.current) return;

        const contentElement = contentRef.current;
        const scrollHeight = contentElement.scrollHeight;
        const availableHeight = contentElement.offsetHeight;

        // No overflow, update prev and return
        if (scrollHeight <= availableHeight + 1) { // tolerance
            prevChildrenRef.current = [...childNodes];
            // Clear split tracking when no overflow (tables fit properly)
            splitTablesRef.current.clear();
            return;
        }

        // Get page node and child IDs in order
        const pageNode = query.node(id).get();
        if (!pageNode) return;
        const childIds = pageNode.data.nodes || [];

        // Get content bounding rect for relative positions
        const contentRect = contentElement.getBoundingClientRect();

        // Find the first overflowing child
        let firstOverflowIndex = -1;
        for (let i = 0; i < childIds.length; i++) {
            const childId = childIds[i];
            const childNode = query.node(childId).get();
            if (!childNode) continue;
            const childDom = childNode.dom;

            if (!childDom) continue; // Not rendered yet

            const childRect = childDom.getBoundingClientRect();
            const relativeTop = childRect.top - contentRect.top;
            const childHeight = childRect.height;

            if (relativeTop + childHeight > availableHeight) {
                firstOverflowIndex = i;

                // Special handling for Table components - split rows instead of moving entire table
                if (isTableComponent(childNode)) {
                    try {
                        const tableProps = childNode.data.props || {};
                        const tableRows = tableProps.rows || [];
                        const tableColumns = tableProps.columns || [];

                        if (tableRows.length === 0) {
                            // No rows to split, use standard move logic
                            break;
                        }

                        // Calculate how many rows fit
                        const tableDom = childDom as HTMLElement;
                        const tableRect = tableDom.getBoundingClientRect();
                        const remainingHeight = availableHeight - relativeTop;

                        // Find table elements using refs would be ideal, but we'll use DOM queries as fallback
                        const tableElement = tableDom.querySelector('table');
                        if (!tableElement) {
                            break; // Fallback to standard move
                        }

                        const tbody = tableElement.querySelector('tbody');
                        if (!tbody) {
                            break; // Fallback to standard move
                        }

                        const allRows = Array.from(tbody.querySelectorAll('tr'));
                        // Note: allRows is DOM elements, but we use tableProps.rows for actual data splitting
                        const header = tableElement.querySelector('thead');
                        const headerHeight = header ? header.getBoundingClientRect().height : 0;

                        // Calculate title height if exists
                        const titleElement = tableDom.querySelector('[class*="px-4 py-3"]');
                        const titleHeight = titleElement ? titleElement.getBoundingClientRect().height : 0;

                        // Calculate row heights
                        const rowHeights: number[] = [];
                        allRows.forEach((row) => {
                            const rowRect = row.getBoundingClientRect();
                            rowHeights.push(rowRect.height);
                        });

                        let cumulativeHeight = headerHeight + titleHeight;
                        let rowsThatFit = 0;

                        for (let j = 0; j < rowHeights.length; j++) {
                            const nextCumulativeHeight = cumulativeHeight + rowHeights[j];
                            if (nextCumulativeHeight <= remainingHeight) {
                                cumulativeHeight = nextCumulativeHeight;
                                rowsThatFit++;
                            } else {
                                break;
                            }
                        }

                        // Calculate page dimensions for logging
                        const pageProps = pageNode.data.props || {};
                        const pagePaddingTop = pageProps.pt || 20;
                        const pagePaddingBottom = pageProps.pb || 20;
                        const pageHeight = pageProps.pageHeight || 1123;
                        const availablePageHeight = pageHeight - pagePaddingTop - pagePaddingBottom;
                        const tableHeight = childHeight;

                        // Log all calculations
                        console.log('=== TABLE PAGINATION CALCULATIONS ===');
                        console.log('Table ID:', childId);
                        console.log('Page ID:', id);
                        console.log('--- Page Dimensions ---');
                        console.log('Page Height:', pageHeight, 'px');
                        console.log('Page Padding Top:', pagePaddingTop, 'px');
                        console.log('Page Padding Bottom:', pagePaddingBottom, 'px');
                        console.log('Available Page Height:', availablePageHeight, 'px');
                        console.log('--- Table Dimensions ---');
                        console.log('Table Height:', tableHeight, 'px');
                        console.log('Table Top (relative to page):', relativeTop, 'px');
                        console.log('Remaining Page Height from table:', remainingHeight, 'px');
                        console.log('--- Table Structure ---');
                        console.log('Total Rows:', tableRows.length);
                        console.log('Header Height:', headerHeight, 'px');
                        console.log('Title Height:', titleHeight, 'px');
                        console.log('Row Heights:', rowHeights);
                        console.log('--- Pagination Results ---');
                        console.log('Rows that fit:', rowsThatFit, 'of', tableRows.length);
                        console.log('Rows that overflow:', Math.max(0, tableRows.length - rowsThatFit));
                        console.log('Table exceeds page?', tableHeight > remainingHeight);
                        console.log('Total Table Height vs Remaining:', {
                            tableHeight,
                            remainingHeight,
                            exceeds: tableHeight > remainingHeight,
                            overflowAmount: Math.max(0, tableHeight - remainingHeight)
                        });
                        console.log('=====================================');

                        // Only split if we can fit at least some rows and haven't already split this table
                        if (rowsThatFit > 0 && rowsThatFit < tableRows.length && !splitTablesRef.current.has(childId)) {
                            // Mark this table as being split to prevent re-triggering
                            splitTablesRef.current.add(childId);

                            console.log('[Page Table Pagination] Splitting table:', {
                                tableId: childId,
                                totalRows: tableRows.length,
                                rowsThatFit,
                                rowsToMove: tableRows.length - rowsThatFit
                            });

                            // Split the rows (using tableProps.rows which is the actual data array, not DOM elements)
                            const rowsToKeep = tableRows.slice(0, rowsThatFit);
                            const rowsToMove = tableRows.slice(rowsThatFit);

                            // Use existing tableGroupId or create new one from original table ID
                            const tableGroupId = tableProps.tableGroupId || childId;

                            // Update current table to keep only rows that fit (use tableProps.rows for actual data)
                            actions.setProp(childId, (props: any) => {
                                props.rows = tableRows.slice(0, rowsThatFit);
                                props.tableGroupId = tableGroupId;
                            });

                            // Get or create next page
                            const docId = pageNode.data.parent;
                            if (!docId) {
                                prevChildrenRef.current = [...childIds];
                                return;
                            }

                            const docNode = query.node(docId).get();
                            if (!docNode) {
                                prevChildrenRef.current = [...childIds];
                                return;
                            }

                            const pageIds = docNode.data.nodes || [];
                            const currentPageIndex = pageIds.indexOf(id);
                            let nextPageId = currentPageIndex + 1 < pageIds.length ? pageIds[currentPageIndex + 1] : null;

                            if (!nextPageId) {
                                const newPageNumber = pageIds.length + 1;
                                // Use imported Page component directly (it's in the resolver)
                                const newPageTree = query.parseReactElement(
                                    <Element
                                        is={Page}
                                        {...DEFAULT_PAGE_PROPS}
                                        pageNumber={newPageNumber}
                                        canvas
                                    />
                                ).toNodeTree();
                                actions.addNodeTree(newPageTree, docId, currentPageIndex + 1);
                                nextPageId = newPageTree.rootNodeId;
                            }

                            if (nextPageId) {
                                // Check if there's already a continuation table on the next page
                                const nextPageNode = query.node(nextPageId).get();
                                const nextPageChildren = nextPageNode?.data?.nodes || [];

                                // Look for existing continuation table
                                let continuationTableId: string | null = null;
                                for (const nextPageChildId of nextPageChildren) {
                                    const childNode = query.node(nextPageChildId).get();
                                    if (isTableComponent(childNode)) {
                                        const childProps = childNode.data.props || {};
                                        // Check by tableGroupId - find continuation table (not the original table)
                                        if (childProps.tableGroupId === tableGroupId && nextPageChildId !== childId) {
                                            continuationTableId = nextPageChildId;
                                            break;
                                        }
                                    }
                                }

                                if (continuationTableId) {
                                    // Append rows to existing continuation table
                                    const existingTable = query.node(continuationTableId).get();
                                    const existingRows = existingTable.data.props?.rows || [];
                                    actions.setProp(continuationTableId, (props: any) => {
                                        props.rows = [...existingRows, ...rowsToMove];
                                        props.tableGroupId = tableGroupId;
                                    });

                                    // If the original table is selected, also select the continuation table
                                    try {
                                        const store = (editor as any).store;

                                        if (store && typeof store.getState === 'function') {
                                            const currentState = store.getState();
                                            const currentSelected = currentState.events?.selected || new Set();

                                            // Check if the original table is selected
                                            if (currentSelected.has(childId) && !currentSelected.has(continuationTableId)) {
                                                const newSelected = new Set(currentSelected);
                                                newSelected.add(continuationTableId);

                                                const storeActions = (store as any).actions;
                                                if (storeActions?.setState && typeof storeActions.setState === 'function') {
                                                    storeActions.setState((state: any) => {
                                                        state.events.selected = newSelected;
                                                    });
                                                }
                                            }
                                        }
                                    } catch (error) {
                                        console.error('[Page Table Pagination] Error selecting continuation table:', error);
                                    }

                                    console.log('[Page Table Pagination] Appended rows to existing continuation table');
                                } else {
                                    // Create new continuation table on next page
                                    // Copy all props from the original table to ensure style consistency
                                    const continuationTableProps = {
                                        ...tableProps,
                                        rows: rowsToMove, // Replace the rows with only the overflowing ones
                                        tableGroupId: tableGroupId, // Ensure it's part of the same group
                                        columns: tableColumns // Explicitly set columns
                                    } as any; // Type assertion needed for spread operator with dynamic props

                                    const continuationTableTree = query.parseReactElement(
                                        <Element
                                            is={Table}
                                            {...continuationTableProps}
                                        />
                                    ).toNodeTree();

                                    actions.addNodeTree(continuationTableTree, nextPageId, 0);

                                    // If the original table is selected, also select the new continuation table
                                    try {
                                        const store = (editor as any).store;

                                        if (store && typeof store.getState === 'function') {
                                            const currentState = store.getState();
                                            const currentSelected = currentState.events?.selected || new Set();

                                            // Check if the original table is selected
                                            if (currentSelected.has(childId)) {
                                                const continuationTableId = continuationTableTree.rootNodeId;
                                                const newSelected = new Set(currentSelected);
                                                newSelected.add(continuationTableId);

                                                const storeActions = (store as any).actions;
                                                if (storeActions?.setState && typeof storeActions.setState === 'function') {
                                                    storeActions.setState((state: any) => {
                                                        state.events.selected = newSelected;
                                                    });
                                                }
                                            }
                                        }
                                    } catch (error) {
                                        console.error('[Page Table Pagination] Error selecting continuation table:', error);
                                    }

                                    console.log('[Page Table Pagination] Table split completed - new continuation table created');
                                }
                            }

                            // Update prev and return (table handled, continue checking other components)
                            prevChildrenRef.current = [...childIds];
                            return;
                        }
                    } catch (error) {
                        console.error('[Page Table Pagination] Error splitting table:', error);
                        // Fall through to standard move logic
                    }
                }

                // Check if this component is too tall for any page
                if (childHeight > availableHeight) {
                    console.warn(`Component ${childId} is taller than page height. Allowing overflow.`);
                    prevChildrenRef.current = [...childIds];
                    return;
                }
                break;
            }
        }

        if (firstOverflowIndex === -1 || firstOverflowIndex === 0) {
            // No split point found or first component overflows (can't move)
            console.warn(`Unable to reflow page ${id}: No valid split point.`);
            prevChildrenRef.current = [...childIds];
            return;
        }

        // Standard move logic for overflowing components
        const overflowingIds = childIds.slice(firstOverflowIndex);

        // Get or create next page
        const docId = pageNode.data.parent;
        if (!docId) return;
        const docNode = query.node(docId).get();
        if (!docNode) return;
        const pageIds = docNode.data.nodes;
        const currentIndex = pageIds.indexOf(id);
        let nextPageId = currentIndex + 1 < pageIds.length ? pageIds[currentIndex + 1] : null;

        if (!nextPageId) {
            const newPageNumber = pageIds.length + 1;
            // Use imported Page component directly (it's in the resolver)
            const newPageTree = query.parseReactElement(
                <Element
                    is={Page}
                    {...DEFAULT_PAGE_PROPS}
                    pageNumber={newPageNumber}
                    canvas
                />
            ).toNodeTree();
            actions.addNodeTree(newPageTree, docId, currentIndex + 1);
            nextPageId = newPageTree.rootNodeId;
        }

        if (!nextPageId) return;

        // Move overflowing components to next page in order
        for (let i = 0; i < overflowingIds.length; i++) {
            const childId = overflowingIds[i];
            // Move to the start of the next page, preserving order
            actions.move(childId, nextPageId, i);
        }

        // Update prev after moves
        prevChildrenRef.current = [...childIds];

    }, [id, childNodes, actions, query, pt, pb, pageHeight]); // Add pt, pb, pageHeight as deps for size changes

    return (
        <div
            ref={(ref: HTMLDivElement | null) => { if (ref) connect(ref) }}
            data-page={calculatedPageNumber}
            style={{
                padding: `${pt}px ${pr}px ${pb}px ${pl}px`,
                backgroundColor: `${backgroundColor}`,
                width: `${pageWidth}px`,
                height: `${pageHeight}px`,
                maxWidth: "100%",
                boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
                borderRadius: "4px",
                position: "relative",
                margin: "0 auto 16px auto"
            }}
            className={`relative border ${borderClass} border-dashed`}
        >
            <ComponentToolbar
                displayName={displayName}
                isActive={isActive}
                toolbarStyle={toolbarStyle}
                onMove={(ref: HTMLSpanElement | null) => { if (ref) drag(ref) }}
                onDelete={() => {
                    try {
                        if (id) {
                            const nodeExists = query.node(id).get()
                            if (nodeExists) {
                                actions.delete(id)
                            } else {
                                console.warn('Node does not exist, skipping deletion')
                            }
                        }
                    } catch (error) {
                        console.warn('Node deletion failed - node may have been removed:', error)
                    }
                }}
                canDelete={query.node(id).isDeletable()}
            />

            {/* Page Number */}
            <div className="absolute bottom-2 right-2 text-xs text-default-400">
                Page {String(calculatedPageNumber)}
            </div>

            {/* Drop zone for other components */}
            <div ref={contentRef} className="w-full h-full min-h-[200px]">
                {children}
            </div>
        </div>
    )
}

const PageSettings = () => {
    const { actions: { setProp }, pt, pr, pb, pl, backgroundColor, pageNumber, toolbarStyle } = useNode((node) => ({
        pt: node.data.props.pt,
        pr: node.data.props.pr,
        pb: node.data.props.pb,
        pl: node.data.props.pl,
        backgroundColor: node.data.props.backgroundColor,
        pageNumber: node.data.props.pageNumber,
        toolbarStyle: node.data.props.toolbarStyle
    }))

    const [colour, setColour] = useColor(backgroundColor || "#ffffff")

    return (
        <Accordion variant="light" itemClasses={ITEM_CLASSES} showDivider={false}>
            <AccordionItem key="1" aria-label="padding" title="Page Padding">
                <SettingSlider
                    label="Top"
                    value={pt}
                    onChange={updateProp(setProp, 'pt', SLIDER_CONFIGS.padding.min, SLIDER_CONFIGS.padding.max)}
                    minValue={SLIDER_CONFIGS.padding.min}
                    maxValue={SLIDER_CONFIGS.padding.max}
                    step={SLIDER_CONFIGS.padding.step}
                />
                <SettingSlider
                    label="Right"
                    value={pr}
                    onChange={updateProp(setProp, 'pr', SLIDER_CONFIGS.padding.min, SLIDER_CONFIGS.padding.max)}
                    minValue={SLIDER_CONFIGS.padding.min}
                    maxValue={SLIDER_CONFIGS.padding.max}
                    step={SLIDER_CONFIGS.padding.step}
                    className="mt-2"
                />
                <SettingSlider
                    label="Bottom"
                    value={pb}
                    onChange={updateProp(setProp, 'pb', SLIDER_CONFIGS.padding.min, SLIDER_CONFIGS.padding.max)}
                    minValue={SLIDER_CONFIGS.padding.min}
                    maxValue={SLIDER_CONFIGS.padding.max}
                    step={SLIDER_CONFIGS.padding.step}
                    className="mt-2"
                />
                <SettingSlider
                    label="Left"
                    value={pl}
                    onChange={updateProp(setProp, 'pl', SLIDER_CONFIGS.padding.min, SLIDER_CONFIGS.padding.max)}
                    minValue={SLIDER_CONFIGS.padding.min}
                    maxValue={SLIDER_CONFIGS.padding.max}
                    step={SLIDER_CONFIGS.padding.step}
                    className="mt-2"
                />
                </AccordionItem>
            <AccordionItem key="2" aria-label="backgroundColor" title="Background">
                <ColorPicker
                    color={colour}
                    onChange={setColour}
                    onChangeComplete={({ hex }: { hex: string }) => {
                        setProp((props: any) => props.backgroundColor = hex)
                    }}
                    hideInput={["hsv"]}
                />
            </AccordionItem>
            <AccordionItem key="3" aria-label="toolbar" title="Toolbar Style">
                <div className="flex flex-col gap-2">
                    <div className="text-xs text-default-500 mb-2">Choose toolbar appearance</div>
                    <div className="grid grid-cols-2 gap-2">
                        {getToolbarStyleKeys().map((key) => (
                            <button
                                key={key}
                                className={`p-2 rounded-md text-xs font-medium transition-all duration-150 ${toolbarStyle === key
                                    ? 'bg-primary-500 text-white shadow-md'
                                    : 'bg-default-100 hover:bg-default-200 text-default-700'
                                    }`}
                                onClick={() => setProp((props: any) => props.toolbarStyle = key)}
                            >
                                {key.charAt(0).toUpperCase() + key.slice(1)}
                            </button>
                        ))}
                    </div>
                </div>
            </AccordionItem>
        </Accordion>
    )
}

Page.craft = {
    props: {
        pt: 20,
        pr: 20,
        pb: 20,
        pl: 20,
        backgroundColor: "#ffffff",
        pageWidth: 794,
        pageHeight: 1123,
        pageNumber: 1,
        toolbarStyle: "gradient"
    },
    custom: {
        displayName: "Page"
    },
    related: {
        settings: PageSettings
    },
    isCanvas: true,
    rules: {
        // Allow Page to be dropped in any canvas, let Document's canMoveIn handle the restriction
        canDrop: (targetNode: any, currentNode: any) => {
            // Handle null/undefined inputs gracefully
            if (!targetNode || !currentNode) {
                return false;
            }

            // Allow dropping in any canvas - the Document's canMoveIn rule will handle the restriction
            const targetData = targetNode?.data;
            const isCanvas = targetData?.type?.craft?.isCanvas === true ||
                targetData?.craft?.isCanvas === true ||
                targetData?.isCanvas === true;

            return Boolean(isCanvas);
        },
        // Allow Text, Table, Image and other components inside Page (but not other Pages)
        canMoveIn: (incomingNodes: any, self: any, helpers: any) => {
            // Handle null/undefined inputs gracefully
            if (!incomingNodes || !self) {
                return false;
            }

            const nodes = Array.isArray(incomingNodes) ? incomingNodes : [incomingNodes];

            // Filter out null/undefined nodes
            const validNodes = nodes.filter(node => node && node.data);

            if (validNodes.length === 0) {
                return false;
            }

            for (const node of validNodes) {
                // Prevent Pages from being nested inside other Pages
                if (isPageComponent(node)) {
                    return false;
                }

                // Check via node query if available and helpers exist
                if (node?.id && helpers?.query) {
                    try {
                        const queriedNode = helpers.query.node(node.id).get();
                        if (isPageComponent(queriedNode)) {
                            return false;
                        }
                    } catch (e) {
                        // Skip invalid nodes - fall back to original check
                    }
                }
            }

            // Allow all other components (Text, Table, Image, etc.)
            return true;
        }
    }
}

export default Page
