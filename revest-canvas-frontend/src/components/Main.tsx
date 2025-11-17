"use client";

import { Editor, Element, Frame, useEditor } from "@craftjs/core";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect } from "react";
import { IoAlertCircle } from "react-icons/io5";
import { PageProvider } from "../contexts/PageContext";
import { TableSelectionHandler } from "../handlers/TableSelectionHandler";
import { getTemplateById } from "../utils/templates";
import BarChart from "./draggableComponents/Charts/BarChart";
import Divider from "./draggableComponents/Divider";
import Document from "./Document";
import EditorHeader from "./EditorHeader";
import Image from "./draggableComponents/Image";
import LeftSidebar from "./LeftSidebar";
import LineChart from "./draggableComponents/Charts/LineChart";
import Page from "./draggableComponents/Page";
import PieChart from "./draggableComponents/Charts/PieChart";
import { StyledPopup } from "./shared/StyledPopup";
import Table from "./draggableComponents/Table";
import Text from "./draggableComponents/Text/Text";

// Constants
const DEFAULT_PAGE_PROPS = {
    backgroundColor: "#fff",
    pt: 20,
    pr: 20,
    pb: 20,
    pl: 20,
    pageWidth: 794,
    pageHeight: 1123
} as const

const DEFAULT_TEXT_PROPS = {
    text: "Hello World!",
    fontSize: 20,
    align: "left" as const,
    weight: 400 as const,
    mt: 5,
    mr: 0,
    mb: 5,
    ml: 0,
    color: "#11181c",
    placeholders: []
}

const DEFAULT_DOCUMENT_PROPS = {
    ...DEFAULT_PAGE_PROPS,
    documentName: "Untitled Document"
} as const

// Types
interface MainProps { }

const Main = ({ ...props }: MainProps) => {
    const searchParams = useSearchParams();

    return (
        <PageProvider>
            <Editor
                resolver={{
                    Document,
                    Page,
                    Text,
                    Table,
                    PieChart,
                    BarChart,
                    LineChart,
                    Image,
                    Divider
                }}
            >
                <TemplateLoader />
                <TableSelectionHandler />
                <div className="h-screen bg-gray-100 flex">
                    {/* Left Sidebar */}
                    <LeftSidebar />

                    {/* Main Content Area */}
                    <div className="flex-1 flex flex-col overflow-hidden">
                        {/* Editor Header - Above editor but not above sidebar */}
                        <EditorHeader />

                        {/* Editor Content */}
                        <div className="flex-1 overflow-auto">
                            <div className="flex justify-center p-8 min-h-0">
                            <FrameWrapper>
                                <Frame>
                                    <Element
                                        is={Document}
                                        {...DEFAULT_DOCUMENT_PROPS}
                                        canvas
                                    >
                                        <Element
                                            is={Page}
                                            {...DEFAULT_PAGE_PROPS}
                                            pageNumber={1}
                                            toolbarStyle="gradient"
                                            canvas
                                        >
                                            <Text {...DEFAULT_TEXT_PROPS} />
                                        </Element>
                                        <Element
                                            is={Page}
                                            {...DEFAULT_PAGE_PROPS}
                                            pageNumber={2}
                                            toolbarStyle="gradient"
                                            canvas
                                        >
                                            <Text {...{ ...DEFAULT_TEXT_PROPS, text: "Page 2 Content" }} />
                                        </Element>
                                    </Element>
                                </Frame>
                                </FrameWrapper>
                            </div>
                        </div>
                    </div>
                </div>
            </Editor>
        </PageProvider>
    )
}

// Template Loader Component - Loads template from URL on mount (only once)
const TemplateLoader = () => {
    const searchParams = useSearchParams();
    const { actions } = useEditor();
    const router = useRouter();
    const loadedTemplateIdRef = React.useRef<string | null>(null);
    const shownNotFoundRef = React.useRef<string | null>(null);
    const processingRef = React.useRef<string | null>(null);
    const [showNotFoundPopup, setShowNotFoundPopup] = React.useState(false);
    const [notFoundTemplateId, setNotFoundTemplateId] = React.useState<string | null>(null);

    useEffect(() => {
        const loadTemplateFromUrl = async () => {
            const templateId = searchParams.get('template');
            
            // Only load if template ID changed and we haven't loaded it yet
            if (templateId && templateId !== loadedTemplateIdRef.current) {
                // Prevent duplicate processing
                if (processingRef.current === templateId) {
                    return;
                }
                processingRef.current = templateId;
                
                // Reset shownNotFoundRef if template ID changed
                if (shownNotFoundRef.current !== templateId) {
                    shownNotFoundRef.current = null;
                }
                
                try {
                    const template = await getTemplateById(templateId);
                    
                    // Check if template exists and has valid data
                    if (!template) {
                        // Template not found - only show popup if we haven't shown it for this template yet
                        if (shownNotFoundRef.current !== templateId) {
                            setNotFoundTemplateId(templateId);
                            setShowNotFoundPopup(true);
                            shownNotFoundRef.current = templateId;
                        }
                        processingRef.current = null;
                        return;
                    }

                    if (template.data && template.data.length > 0) {
                        const firstPage = template.data[0];
                        if (firstPage.components) {
                            let componentsData = firstPage.components;
                            let serializedData: string;
                            
                            if (typeof componentsData === 'string') {
                                serializedData = componentsData;
                            } else {
                                serializedData = JSON.stringify(componentsData);
                            }

                            // Load template into editor
                            actions.deserialize(serializedData);

                            // Mark as loaded
                            loadedTemplateIdRef.current = templateId;

                            // Dispatch event to notify EditorHeader
                            window.dispatchEvent(new CustomEvent('templateLoaded', {
                                detail: {
                                    templateId: template.template_id,
                                    templateName: template.template_name
                                }
                            }));

                            console.log('✅ Template loaded from URL:', template.template_name);
                            // Hide any previous not found popup
                            setShowNotFoundPopup(false);
                            shownNotFoundRef.current = null;
                            processingRef.current = null;
                            return;
                        }
                    }
                    
                    // Template exists but has no valid data
                    if (shownNotFoundRef.current !== templateId) {
                        setNotFoundTemplateId(templateId);
                        setShowNotFoundPopup(true);
                        shownNotFoundRef.current = templateId;
                    }
                    processingRef.current = null;
                } catch (error) {
                    console.error('Failed to load template from URL:', error);
                    // Template not found - only show popup if we haven't shown it for this template yet
                    if (shownNotFoundRef.current !== templateId) {
                        setNotFoundTemplateId(templateId);
                        setShowNotFoundPopup(true);
                        shownNotFoundRef.current = templateId;
                    }
                    processingRef.current = null;
                }
            } else if (!templateId) {
                // Template ID cleared from URL
                processingRef.current = null;
                shownNotFoundRef.current = null;
                loadedTemplateIdRef.current = null;
            }
        };

        loadTemplateFromUrl();
    }, [searchParams]);

    const handleCreateNewTemplate = () => {
        // Close popup first
        setShowNotFoundPopup(false);
        setNotFoundTemplateId(null);
        
        // Reset refs
        loadedTemplateIdRef.current = null;
        shownNotFoundRef.current = null;
        processingRef.current = null;
        
        // Clear template from URL
        const params = new URLSearchParams(searchParams.toString());
        params.delete('template');
        const newUrl = params.toString() ? `?${params.toString()}` : window.location.pathname;
        router.replace(newUrl, { scroll: false });
        
        // Dispatch event to clear template tracking
        window.dispatchEvent(new CustomEvent('templateCleared'));
    };

    // Prevent closing the popup via X button or clicking outside
    // User must click "Create New Template" to proceed
    const handlePreventClose = () => {
        // Do nothing - prevent closing
    };

    if (!showNotFoundPopup) return null;

    return (
        <StyledPopup
            isOpen={showNotFoundPopup}
            onClose={handlePreventClose}
            title="Template Not Found"
            width="auto"
            maxWidth="500px"
            height="auto"
            maxHeight="300px"
            showCloseButton={false}
        >
            <div className="p-4">
                <div className="flex items-start gap-3">
                    <IoAlertCircle className="text-3xl text-red-500 flex-shrink-0 mt-1" />
                    <div className="flex-1">
                        <p className="text-white/90 text-lg leading-relaxed">
                            The template with ID <code className="bg-white/10 px-2 py-1 rounded text-sm">{notFoundTemplateId}</code> does not exist.
                        </p>
                    </div>
                </div>
                
                {/* Divider */}
                <div className="my-4 border-t border-white/20"></div>
                
                {/* Button aligned with icon */}
                <div className="flex items-start gap-3">
                    <div className="w-8 flex-shrink-0"></div>
                    <button
                        onClick={handleCreateNewTemplate}
                        className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium rounded-lg transition-all duration-200 hover:scale-105"
                    >
                        Create New Template
                    </button>
                </div>
            </div>
        </StyledPopup>
    );
};

// Simple FrameWrapper component
const FrameWrapper = ({ children }: { children: React.ReactNode }) => {
    return (
        <div className="w-full">
            {children}
        </div>
    )
}

export default Main
