"use client";

import { useNode } from "@craftjs/core";
import { Accordion, AccordionItem } from "@heroui/react";
import { CategoryScale, Chart as ChartJS, Legend, LinearScale, LineElement, PointElement, Title, Tooltip } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { BaseChart, BaseChartSettings, type BaseChartProps, type ChartData } from './BaseChart';

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

// Types
interface LineChartProps extends Omit<BaseChartProps, 'data'> {
    data: ChartData;
}

// Default colors for line chart
const DEFAULT_COLORS = {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderColor: '#3B82F6',
    pointBackgroundColor: '#3B82F6',
    pointBorderColor: '#ffffff',
    pointBorderWidth: 2,
    pointRadius: 4,
    borderWidth: 2
};

// LineChart Component
const LineChart = ({
    data,
    width,
    height,
    mt,
    mr,
    mb,
    ml,
    backgroundColor,
    borderColor,
    toolbarStyle = "gradient"
}: LineChartProps) => {
    // Prepare chart data
    const chartData = {
        labels: data.labels,
        datasets: [{
            ...data.datasets[0],
            backgroundColor: data.datasets[0]?.backgroundColor || DEFAULT_COLORS.backgroundColor,
            borderColor: data.datasets[0]?.borderColor || DEFAULT_COLORS.borderColor,
            pointBackgroundColor: data.datasets[0]?.pointBackgroundColor || DEFAULT_COLORS.pointBackgroundColor,
            pointBorderColor: data.datasets[0]?.pointBorderColor || DEFAULT_COLORS.pointBorderColor,
            pointBorderWidth: data.datasets[0]?.pointBorderWidth || DEFAULT_COLORS.pointBorderWidth,
            pointRadius: data.datasets[0]?.pointRadius || DEFAULT_COLORS.pointRadius,
            borderWidth: data.datasets[0]?.borderWidth || DEFAULT_COLORS.borderWidth,
            fill: true,
            tension: 0.1
        }]
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: false
            },
            tooltip: {
                callbacks: {
                    label: function (context: any) {
                        const label = context.dataset.label || '';
                        const value = context.parsed.y;
                        return `${label}: ${value}`;
                    }
                }
            }
        },
        scales: {
            y: {
                beginAtZero: true,
                grid: {
                    color: 'rgba(0, 0, 0, 0.1)'
                }
            },
            x: {
                grid: {
                    color: 'rgba(0, 0, 0, 0.1)'
                }
            }
        }
    };

    return (
        <BaseChart
            data={data}
            width={width}
            height={height}
            mt={mt}
            mr={mr}
            mb={mb}
            ml={ml}
            backgroundColor={backgroundColor}
            borderColor={borderColor}
            toolbarStyle={toolbarStyle}
        >
            <Line data={chartData} options={options} />
        </BaseChart>
    );
};

// LineChart Settings Component
const LineChartSettings = () => {
    const { actions: { setProp }, data } = useNode((node) => ({
        data: node.data.props.data
    }));

    const updateLineColor = (color: string) => {
        setProp((props: any) => {
            const newData = { ...props.data };
            if (!newData.datasets[0]) {
                newData.datasets[0] = {};
            }
            newData.datasets[0].borderColor = color;
            newData.datasets[0].pointBackgroundColor = color;
            props.data = newData;
        });
    };

    const updateFillColor = (color: string) => {
        setProp((props: any) => {
            const newData = { ...props.data };
            if (!newData.datasets[0]) {
                newData.datasets[0] = {};
            }
            newData.datasets[0].backgroundColor = color;
            props.data = newData;
        });
    };

    const updateLineWidth = (width: number) => {
        setProp((props: any) => {
            const newData = { ...props.data };
            if (!newData.datasets[0]) {
                newData.datasets[0] = {};
            }
            newData.datasets[0].borderWidth = width;
            props.data = newData;
        });
    };

    const updatePointSize = (size: number) => {
        setProp((props: any) => {
            const newData = { ...props.data };
            if (!newData.datasets[0]) {
                newData.datasets[0] = {};
            }
            newData.datasets[0].pointRadius = size;
            props.data = newData;
        });
    };

    const updateTension = (tension: number) => {
        setProp((props: any) => {
            const newData = { ...props.data };
            if (!newData.datasets[0]) {
                newData.datasets[0] = {};
            }
            newData.datasets[0].tension = tension;
            props.data = newData;
        });
    };

    return (
        <>
            <BaseChartSettings chartType="line" />

            <div className="mt-4">
                <Accordion variant="light" itemClasses={{
                    title: "text-sm text-default-600 font-bold",
                    trigger: "py-3"
                }} showDivider={false}>
                    <AccordionItem key="line-style" aria-label="line-style" title="Line Style">
                        <div className="space-y-4">
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-default-600 w-20">Line Color:</span>
                                <input
                                    type="color"
                                    value={data.datasets[0]?.borderColor || DEFAULT_COLORS.borderColor}
                                    onChange={(e) => updateLineColor(e.target.value)}
                                    className="w-8 h-8 rounded border cursor-pointer"
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-default-600 w-20">Fill Color:</span>
                                <input
                                    type="color"
                                    value={data.datasets[0]?.backgroundColor || DEFAULT_COLORS.backgroundColor}
                                    onChange={(e) => updateFillColor(e.target.value)}
                                    className="w-8 h-8 rounded border cursor-pointer"
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-default-600 w-20">Line Width:</span>
                                <input
                                    type="range"
                                    min="1"
                                    max="5"
                                    step="1"
                                    value={data.datasets[0]?.borderWidth || DEFAULT_COLORS.borderWidth}
                                    onChange={(e) => updateLineWidth(parseInt(e.target.value))}
                                    className="flex-1"
                                />
                                <span className="text-xs text-default-500 w-8">
                                    {data.datasets[0]?.borderWidth || DEFAULT_COLORS.borderWidth}
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-default-600 w-20">Point Size:</span>
                                <input
                                    type="range"
                                    min="0"
                                    max="8"
                                    step="1"
                                    value={data.datasets[0]?.pointRadius || DEFAULT_COLORS.pointRadius}
                                    onChange={(e) => updatePointSize(parseInt(e.target.value))}
                                    className="flex-1"
                                />
                                <span className="text-xs text-default-500 w-8">
                                    {data.datasets[0]?.pointRadius || DEFAULT_COLORS.pointRadius}
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-default-600 w-20">Smoothness:</span>
                                <input
                                    type="range"
                                    min="0"
                                    max="1"
                                    step="0.1"
                                    value={data.datasets[0]?.tension || 0.1}
                                    onChange={(e) => updateTension(parseFloat(e.target.value))}
                                    className="flex-1"
                                />
                                <span className="text-xs text-default-500 w-8">
                                    {((data.datasets[0]?.tension || 0.1) * 100).toFixed(0)}%
                                </span>
                            </div>
                        </div>
                    </AccordionItem>
                </Accordion>
            </div>
        </>
    );
};

// Craft.js Configuration
LineChart.craft = {
    props: {
        data: {
            labels: ["January", "February", "March", "April", "May", "June"],
            datasets: [{
                label: "Sales",
                data: [12, 19, 3, 5, 2, 3],
                backgroundColor: DEFAULT_COLORS.backgroundColor,
                borderColor: DEFAULT_COLORS.borderColor,
                pointBackgroundColor: DEFAULT_COLORS.pointBackgroundColor,
                pointBorderColor: DEFAULT_COLORS.pointBorderColor,
                pointBorderWidth: DEFAULT_COLORS.pointBorderWidth,
                pointRadius: DEFAULT_COLORS.pointRadius,
                borderWidth: DEFAULT_COLORS.borderWidth,
                tension: 0.1
            }]
        },
        width: 100,
        height: 400,
        mt: 0,
        mr: 0,
        mb: 10,
        ml: 0,
        backgroundColor: "#ffffff",
        borderColor: "#e5e7eb",
        toolbarStyle: "gradient"
    },
    custom: {
        displayName: "Line Chart"
    },
    related: {
        settings: LineChartSettings
    },
    rules: {
        canDrop: (targetNode: any) => {
            return targetNode?.data?.type?.craft?.custom?.displayName === 'Page' ||
                targetNode?.data?.custom?.displayName === 'Page' ||
                targetNode?.data?.displayName === 'Page';
        }
    }
};

export default LineChart;
