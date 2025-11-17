"use client";

import { Element, useEditor } from "@craftjs/core";
import React, { useState } from "react";
import {
    IoBarChartOutline,
    IoCogOutline,
    IoDocumentTextOutline,
    IoGridOutline,
    IoImageOutline,
    IoPieChartOutline,
    IoTextOutline,
    IoTrendingUpOutline,
    IoFolderOutline,
    IoRemoveOutline
} from "react-icons/io5";
import { getToolbarStyle } from "../config/toolbarStyles";
import { useScrollbarStyles } from "../utils/scrollbarStyles";
import BarChart from "./draggableComponents/Charts/BarChart";
import Divider from "./draggableComponents/Divider";
import Image from "./draggableComponents/Image";
import LineChart from "./draggableComponents/Charts/LineChart";
import Page from "./draggableComponents/Page";
import PieChart from "./draggableComponents/Charts/PieChart";
import Table from "./draggableComponents/Table";
import Text from "./draggableComponents/Text/Text";
import TemplatesTab from "./TemplatesTab";

interface ComponentItemProps {
    icon: React.ReactNode;
    label: string;
    component: React.ReactElement;
    description: string;
    color: string;
}

const ComponentItem: React.FC<ComponentItemProps> = ({ icon, label, component, description, color }) => {
    const { connectors } = useEditor();

    return (
        <div
            ref={(ref: HTMLDivElement | null) => {
                if (ref) {
                    connectors.create(ref, component);
                }
            }}
            className="cursor-pointer transition-all duration-200 hover:scale-105 hover:shadow-lg"
            style={{
                background: "linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)",
                backdropFilter: "blur(10px)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "8px"
            }}
        >
            <div className="p-3">
                <div className="flex items-center gap-3">
                    <div
                        className="p-2 rounded-lg flex items-center justify-center"
                        style={{
                            background: color,
                            color: "white"
                        }}
                    >
                        {icon}
                    </div>
                    <div className="flex-1">
                        <h4 className="text-sm font-semibold text-white">{label}</h4>
                        <p className="text-xs text-gray-300">{description}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Customization Components
const NothingSelected = () => {
    return (
        <div className="py-12 px-6 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-white/20 to-white/10 rounded-2xl flex items-center justify-center">
                <IoCogOutline className="text-white/60 text-xl" />
            </div>
            <h4 className="text-sm font-medium text-white/80 mb-2">No Component Selected</h4>
            <p className="text-xs text-white/60 leading-relaxed mb-4">
                Click on any component in your report<br />
                to customize its properties and styling
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-2 bg-white/10 rounded-lg border border-white/20">
                <IoCogOutline className="text-white/70 text-xs" />
                <span className="text-xs text-white/70 font-medium">Ready to edit</span>
            </div>
        </div>
    );
};

const UnifiedSettingsPanel = () => {
    const { selected } = useEditor((state) => {
        const [currentNodeId]: any = state.events.selected;
        let selected;

        if (currentNodeId) {
            selected = {
                settings: state.nodes[currentNodeId].related && state.nodes[currentNodeId].related.settings,
                displayName: state.nodes[currentNodeId].data.custom?.displayName,
                nodeId: currentNodeId,
            };
        }
        return { selected };
    });

    if (!selected) {
        return <NothingSelected />;
    }

    // Handle components with their default settings
    if (selected.settings) {
        const SettingsComponent = selected.settings;
        return <SettingsComponent />;
    }

    return <NothingSelected />;
};

const CustomizeTab = () => {
    return (
        <div className="flex-1 overflow-y-auto revest-scrollbar">
            <div className="p-4 space-y-4">
                {/* Component Settings Section */}
                <div className="bg-white/10 rounded-xl border border-white/20 overflow-hidden">
                    <div className="px-4 py-3 bg-gradient-to-r from-white/10 to-white/5 border-b border-white/20">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-gradient-to-br from-blue-500/80 to-indigo-600/80 rounded-lg flex items-center justify-center">
                                <IoCogOutline className="text-white text-sm" />
                            </div>
                            <div>
                                <div className="font-semibold text-white">Component Settings</div>
                                <div className="text-xs text-white/60 font-normal">Customize selected elements</div>
                            </div>
                        </div>
                    </div>
                    <div className="p-4">
                        <UnifiedSettingsPanel />
                    </div>
                </div>
            </div>
        </div>
    );
};


const LeftSidebar: React.FC = () => {
    const toolbarStyle = getToolbarStyle("gradient");
    const [activeTab, setActiveTab] = useState<'components' | 'customize' | 'templates'>('components');
    useScrollbarStyles();

    // Listen for settings icon click to switch to customize tab
    React.useEffect(() => {
        const handleOpenSettings = () => {
            setActiveTab('customize');
        };

        window.addEventListener('openComponentSettings', handleOpenSettings);
        return () => {
            window.removeEventListener('openComponentSettings', handleOpenSettings);
        };
    }, []);

    return (
        <div
            className="w-80 h-full flex flex-col"
            style={{
                background: toolbarStyle.background,
                boxShadow: toolbarStyle.shadow
            }}
        >
            {/* Header with Tabs */}
            <div className="p-4 border-b border-white/10">
                <div className="flex items-center gap-3 mb-4">
                    <div
                        className="p-2 rounded-lg"
                        style={{
                            background: "rgba(255, 255, 255, 0.2)",
                            color: "white"
                        }}
                    >
                        <IoGridOutline className="text-lg" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-white">Editor</h2>
                        <p className="text-sm text-white/70">Build your report</p>
                    </div>
                </div>

                {/* Tab Navigation */}
                <div className="flex gap-2">
                    <button
                        onClick={() => setActiveTab('components')}
                        className={`flex-1 px-2 py-2 rounded-lg text-xs font-medium transition-all duration-200 flex items-center justify-center gap-1.5 ${activeTab === 'components'
                            ? 'bg-white/20 text-white border border-white/30'
                            : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
                            }`}
                    >
                        <IoGridOutline className="text-sm" />
                        Components
                    </button>
                    <button
                        onClick={() => setActiveTab('customize')}
                        className={`flex-1 px-2 py-2 rounded-lg text-xs font-medium transition-all duration-200 flex items-center justify-center gap-1.5 ${activeTab === 'customize'
                            ? 'bg-white/20 text-white border border-white/30'
                            : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
                            }`}
                    >
                        <IoCogOutline className="text-sm" />
                        Customize
                    </button>
                    <button
                        onClick={() => setActiveTab('templates')}
                        className={`flex-1 px-2 py-2 rounded-lg text-xs font-medium transition-all duration-200 flex items-center justify-center gap-1.5 ${activeTab === 'templates'
                            ? 'bg-white/20 text-white border border-white/30'
                            : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
                            }`}
                    >
                        <IoFolderOutline className="text-sm" />
                        Templates
                    </button>
                </div>
            </div>

            {/* Tab Content */}
            {activeTab === 'components' && (
                <div className="flex-1 p-4 space-y-3 overflow-y-auto revest-scrollbar">
                    <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-white/80 uppercase tracking-wider">
                            Layout
                        </h3>

                        <ComponentItem
                            icon={<IoDocumentTextOutline className="text-lg" />}
                            label="Page"
                            component={
                                <Element
                                    is={Page}
                                    backgroundColor="#fff"
                                    pt={20}
                                    pr={20}
                                    pb={20}
                                    pl={20}
                                    pageWidth={794}
                                    pageHeight={1123}
                                    pageNumber={1}
                                    toolbarStyle="gradient"
                                    canvas
                                >
                                    <Element
                                        is={Text}
                                        text="New Page"
                                        fontSize={20}
                                        align="left"
                                        weight={400}
                                        mt={5}
                                        mr={0}
                                        mb={5}
                                        ml={0}
                                        color="#11181c"
                                        placeholders={[]}
                                    />
                                </Element>
                            }
                            description="Add a new page"
                            color="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                        />
                    </div>

                    <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-white/80 uppercase tracking-wider">
                            Content
                        </h3>

                        <ComponentItem
                            icon={<IoTextOutline className="text-lg" />}
                            label="Text"
                            component={
                                <Element
                                    is={Text}
                                    text="Text"
                                    fontSize={20}
                                    align="left"
                                    weight={400}
                                    mt={0}
                                    mr={0}
                                    mb={5}
                                    ml={0}
                                    color="#11181c"
                                    placeholders={[]}
                                />
                            }
                            description="Add text content"
                            color="linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)"
                        />

                        <ComponentItem
                            icon={<IoGridOutline className="text-lg" />}
                            label="Table"
                            component={
                                <Element
                                    is={Table}
                                    title="Sample Table"
                                    columns={["Name", "Age", "City"]}
                                    rows={[
                                        { "name": "John Doe", "age": 30, "city": "New York" },
                                        { "name": "Jane Smith", "age": 25, "city": "Los Angeles" }
                                    ]}
                                    width={100}
                                    mt={0}
                                    mr={0}
                                    mb={10}
                                    ml={0}
                                    backgroundColor="#f8fafc"
                                    borderColor="#cbd5e1"
                                    borderWidth={1}
                                    toolbarStyle="gradient"
                                />
                            }
                            description="Add a data table"
                            color="linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)"
                        />

                        <ComponentItem
                            icon={<IoImageOutline className="text-lg" />}
                            label="Image"
                            component={
                                <Element
                                    is={Image}
                                    src=""
                                    alt="Sample Image"
                                    width={100}
                                    height={undefined}
                                    mt={0}
                                    mr={0}
                                    mb={10}
                                    ml={0}
                                    align="center"
                                    borderRadius={0}
                                    toolbarStyle="gradient"
                                />
                            }
                            description="Add an image"
                            color="linear-gradient(135deg, #10b981 0%, #059669 100%)"
                        />

                        <ComponentItem
                            icon={<IoRemoveOutline className="text-lg" />}
                            label="Divider"
                            component={
                                <Element
                                    is={Divider}
                                    width={100}
                                    height={1}
                                    color="#cbd5e1"
                                    style="solid"
                                    mt={10}
                                    mr={0}
                                    mb={10}
                                    ml={0}
                                    align="center"
                                    toolbarStyle="gradient"
                                />
                            }
                            description="Add a horizontal divider"
                            color="linear-gradient(135deg, #6b7280 0%, #4b5563 100%)"
                        />
                    </div>

                    <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-white/80 uppercase tracking-wider">
                            Charts
                        </h3>

                        <ComponentItem
                            icon={<IoPieChartOutline className="text-lg" />}
                            label="Pie Chart"
                            component={
                                <Element
                                    is={PieChart}
                                    data={{
                                        labels: ["Red", "Blue", "Yellow", "Green", "Purple"],
                                        datasets: [{
                                            label: "Dataset 1",
                                            data: [12, 19, 3, 5, 2],
                                            backgroundColor: ["#3B82F6", "#EF4444", "#10B981", "#F59E0B", "#8B5CF6"],
                                            borderColor: "#ffffff",
                                            borderWidth: 2
                                        }]
                                    }}
                                    width={100}
                                    height={400}
                                    mt={0}
                                    mr={0}
                                    mb={10}
                                    ml={0}
                                    backgroundColor="#ffffff"
                                    borderColor="#e5e7eb"
                                    toolbarStyle="gradient"
                                />
                            }
                            description="Add a pie chart"
                            color="linear-gradient(135deg, #f59e0b 0%, #d97706 100%)"
                        />

                        <ComponentItem
                            icon={<IoBarChartOutline className="text-lg" />}
                            label="Bar Chart"
                            component={
                                <Element
                                    is={BarChart}
                                    data={{
                                        labels: ["January", "February", "March", "April", "May", "June"],
                                        datasets: [{
                                            label: "Sales",
                                            data: [12, 19, 3, 5, 2, 3],
                                            backgroundColor: "#3B82F6",
                                            borderColor: "#1E40AF",
                                            borderWidth: 1
                                        }]
                                    }}
                                    width={100}
                                    height={400}
                                    mt={0}
                                    mr={0}
                                    mb={10}
                                    ml={0}
                                    backgroundColor="#ffffff"
                                    borderColor="#e5e7eb"
                                    toolbarStyle="gradient"
                                />
                            }
                            description="Add a bar chart"
                            color="linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)"
                        />

                        <ComponentItem
                            icon={<IoTrendingUpOutline className="text-lg" />}
                            label="Line Chart"
                            component={
                                <Element
                                    is={LineChart}
                                    data={{
                                        labels: ["January", "February", "March", "April", "May", "June"],
                                        datasets: [{
                                            label: "Sales",
                                            data: [12, 19, 3, 5, 2, 3],
                                            backgroundColor: "rgba(59, 130, 246, 0.1)",
                                            borderColor: "#3B82F6",
                                            pointBackgroundColor: "#3B82F6",
                                            pointBorderColor: "#ffffff",
                                            pointBorderWidth: 2,
                                            pointRadius: 4,
                                            borderWidth: 2,
                                            tension: 0.1
                                        }]
                                    }}
                                    width={100}
                                    height={400}
                                    mt={0}
                                    mr={0}
                                    mb={10}
                                    ml={0}
                                    backgroundColor="#ffffff"
                                    borderColor="#e5e7eb"
                                    toolbarStyle="gradient"
                                />
                            }
                            description="Add a line chart"
                            color="linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)"
                        />
                    </div>
                </div>
            )}

            {activeTab === 'customize' && <CustomizeTab />}

            {activeTab === 'templates' && <TemplatesTab />}

            {/* Footer */}
            <div className="p-4 border-t border-white/10">
                <div className="text-center">
                    <p className="text-xs text-white/60">
                        {activeTab === 'components' && 'Drag components to the canvas'}
                        {activeTab === 'customize' && 'Customize your components'}
                        {activeTab === 'templates' && 'Load saved templates'}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default LeftSidebar;
