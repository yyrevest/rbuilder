"use client";

import { useNode } from "@craftjs/core";
import { Accordion, AccordionItem } from "@heroui/react";
import { ColorPicker, useColor } from "react-color-palette";

// Constants

const ITEM_CLASSES = {
    title: "text-sm text-default-600 font-bold",
    trigger: "py-3"
} as const

// Types
interface DocumentProps {
    children: React.ReactNode
    documentName: string
    backgroundColor: string
    pt: number
    pr: number
    pb: number
    pl: number
    pageWidth: number
    pageHeight: number
}

const Document = ({
    children,
    documentName,
    backgroundColor,
    pt,
    pr,
    pb,
    pl,
    pageWidth,
    pageHeight
}: DocumentProps) => {
    const { connectors: { connect, drag }, isHovered, isSelected } = useNode((node) => ({
        isHovered: node.events.hovered,
        isSelected: node.events.selected
    }))

    const isActive = isHovered || isSelected
    const borderClass = isActive ? "border-primary-400" : "border-transparent"

    return (
        <div
            ref={(ref: HTMLDivElement | null) => { if (ref) connect(ref) }}
            style={{
                backgroundColor: backgroundColor,
                padding: `${pt}px ${pr}px ${pb}px ${pl}px`,
                width: `${pageWidth}px`,
                minHeight: `${pageHeight}px`,
                maxWidth: "100%", // Ensure document doesn't exceed viewport
                boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
                borderRadius: "4px",
                position: "relative",
                margin: "0 auto", // Center the document
                overflow: "hidden" // Prevent content from overflowing
            }}
            className={`relative border ${borderClass} border-dashed`}
        >
            <div className="absolute top-2 left-2 text-xs text-default-400">
                {documentName}
            </div>
            <div className="w-full h-full min-h-[200px] space-y-4">
                {children}
            </div>
        </div>
    )
}

const DocumentSettings = () => {
    const { actions: { setProp }, documentName, backgroundColor, pt, pr, pb, pl, pageWidth, pageHeight } = useNode((node) => ({
        documentName: node.data.props.documentName,
        backgroundColor: node.data.props.backgroundColor,
        pt: node.data.props.pt,
        pr: node.data.props.pr,
        pb: node.data.props.pb,
        pl: node.data.props.pl,
        pageWidth: node.data.props.pageWidth,
        pageHeight: node.data.props.pageHeight
    }))

    const [colour, setColour] = useColor(backgroundColor || "#ffffff")

    return (
        <Accordion variant="light" itemClasses={ITEM_CLASSES} showDivider={false}>
            <AccordionItem key="1" aria-label="document" title="Document">
                <div className="flex flex-col gap-3">
                    <input
                        type="text"
                        value={documentName}
                        onChange={(e) => setProp((props: any) => props.documentName = e.target.value)}
                        className="w-full p-2 border rounded"
                        placeholder="Document name..."
                    />
                </div>
            </AccordionItem>
            <AccordionItem key="2" aria-label="background" title="Background">
                <ColorPicker
                    color={colour}
                    onChange={setColour}
                    onChangeComplete={({ hex }: { hex: string }) => {
                        setProp((props: any) => props.backgroundColor = hex)
                    }}
                    hideInput={["hsv"]}
                />
            </AccordionItem>
        </Accordion>
    )
}

Document.craft = {
    props: {
        documentName: "My Document",
        backgroundColor: "#ffffff",
        pt: 20,
        pr: 20,
        pb: 20,
        pl: 20,
        pageWidth: 794,
        pageHeight: 1123
    },
    custom: {
        displayName: "Document"
    },
    related: {
        settings: DocumentSettings
    },
    isCanvas: true,
    rules: {
        // Only allow Pages to be dropped inside Document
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
                // Check if the incoming component is a Page with robust null checks
                const nodeData = node?.data;
                const isPage = nodeData?.type?.craft?.custom?.displayName === 'Page' ||
                    nodeData?.custom?.displayName === 'Page' ||
                    nodeData?.displayName === 'Page' ||
                    nodeData?.type?.displayName === 'Page' ||
                    nodeData?.name === 'Page';

                if (!isPage) {
                    return false;
                }

                // Double-check via node query if available and helpers exist
                if (node?.id && helpers?.query) {
                    try {
                        const queriedNode = helpers.query.node(node.id).get();
                        const queriedData = queriedNode?.data;

                        if (!queriedData) {
                            return false;
                        }

                        const isPageQueried = queriedData?.type?.craft?.custom?.displayName === 'Page' ||
                            queriedData?.custom?.displayName === 'Page' ||
                            queriedData?.displayName === 'Page' ||
                            queriedData?.type?.displayName === 'Page' ||
                            queriedData?.name === 'Page';

                        if (!isPageQueried) {
                            return false;
                        }
                    } catch (e) {
                        // If query fails, fall back to original check
                        // This maintains backward compatibility
                    }
                }
            }

            return true;
        }
    }
}

export default Document
