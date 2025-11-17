"use client";

import { useNode } from "@craftjs/core";
import { Accordion, AccordionItem } from "@heroui/react";
import { BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Title, Tooltip } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { BaseChart, BaseChartSettings, type BaseChartProps, type ChartData } from './BaseChart';

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

// Types
interface BarChartProps extends Omit<BaseChartProps, 'data'> {
    data: ChartData;
}

// Default colors for bar chart
const DEFAULT_COLORS = {
    backgroundColor: '#3B82F6',
    borderColor: '#1E40AF',
    borderWidth: 1
};

// BarChart Component
const BarChart = ({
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
}: BarChartProps) => {
    // Prepare chart data
    const chartData = {
        labels: data.labels,
        datasets: [{
            ...data.datasets[0],
            backgroundColor: data.datasets[0]?.backgroundColor || DEFAULT_COLORS.backgroundColor,
            borderColor: data.datasets[0]?.borderColor || DEFAULT_COLORS.borderColor,
            borderWidth: data.datasets[0]?.borderWidth || DEFAULT_COLORS.borderWidth,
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
                    display: false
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
            <Bar data={chartData} options={options} />
        </BaseChart>
    );
};

// BarChart Settings Component
const BarChartSettings = () => {
    const { actions: { setProp }, data } = useNode((node) => ({
        data: node.data.props.data
    }));

    const updateBarColor = (color: string) => {
        setProp((props: any) => {
            const newData = { ...props.data };
            if (!newData.datasets[0]) {
                newData.datasets[0] = {};
            }
            newData.datasets[0].backgroundColor = color;
            props.data = newData;
        });
    };

    const updateBorderColor = (color: string) => {
        setProp((props: any) => {
            const newData = { ...props.data };
            if (!newData.datasets[0]) {
                newData.datasets[0] = {};
            }
            newData.datasets[0].borderColor = color;
            props.data = newData;
        });
    };

    return (
        <>
            <BaseChartSettings chartType="bar" />

            <div className="mt-4">
                <Accordion variant="light" itemClasses={{
                    title: "text-sm text-default-600 font-bold",
                    trigger: "py-3"
                }} showDivider={false}>
                    <AccordionItem key="bar-style" aria-label="bar-style" title="Bar Style">
                        <div className="space-y-4">
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-default-600 w-20">Bar Color:</span>
                                <input
                                    type="color"
                                    value={data.datasets[0]?.backgroundColor || DEFAULT_COLORS.backgroundColor}
                                    onChange={(e) => updateBarColor(e.target.value)}
                                    className="w-8 h-8 rounded border cursor-pointer"
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-default-600 w-20">Border Color:</span>
                                <input
                                    type="color"
                                    value={data.datasets[0]?.borderColor || DEFAULT_COLORS.borderColor}
                                    onChange={(e) => updateBorderColor(e.target.value)}
                                    className="w-8 h-8 rounded border cursor-pointer"
                                />
                            </div>
                        </div>
                    </AccordionItem>
                </Accordion>
            </div>
        </>
    );
};

// Craft.js Configuration
BarChart.craft = {
    props: {
        data: {
            labels: ["January", "February", "March", "April", "May", "June"],
            datasets: [{
                label: "Sales",
                data: [12, 19, 3, 5, 2, 3],
                backgroundColor: DEFAULT_COLORS.backgroundColor,
                borderColor: DEFAULT_COLORS.borderColor,
                borderWidth: DEFAULT_COLORS.borderWidth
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
        displayName: "Bar Chart"
    },
    related: {
        settings: BarChartSettings
    },
    rules: {
        canDrop: (targetNode: any) => {
            return targetNode?.data?.type?.craft?.custom?.displayName === 'Page' ||
                targetNode?.data?.custom?.displayName === 'Page' ||
                targetNode?.data?.displayName === 'Page';
        }
    }
};

export default BarChart;
