"use client";

import { useNode } from "@craftjs/core";
import { Accordion, AccordionItem } from "@heroui/react";
import { ArcElement, Chart as ChartJS, Legend, Tooltip } from 'chart.js';
import { Pie } from 'react-chartjs-2';
import { BaseChart, BaseChartSettings, type BaseChartProps, type ChartData } from './BaseChart';

// Register Chart.js components
ChartJS.register(ArcElement, Tooltip, Legend);

// Types
interface PieChartProps extends Omit<BaseChartProps, 'data'> {
    data: ChartData;
}

// Default colors for pie chart segments
const DEFAULT_COLORS = [
    '#3B82F6', // Blue
    '#EF4444', // Red
    '#10B981', // Green
    '#F59E0B', // Yellow
    '#8B5CF6', // Purple
    '#F97316', // Orange
    '#06B6D4', // Cyan
    '#84CC16', // Lime
];

// PieChart Component
const PieChart = ({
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
}: PieChartProps) => {
    // Prepare chart data with colors
    const chartData = {
        labels: data.labels,
        datasets: [{
            ...data.datasets[0],
            backgroundColor: data.datasets[0]?.backgroundColor || DEFAULT_COLORS.slice(0, data.labels.length),
            borderColor: data.datasets[0]?.borderColor || '#ffffff',
            borderWidth: data.datasets[0]?.borderWidth || 2,
        }]
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'bottom' as const,
                labels: {
                    padding: 20,
                    usePointStyle: true,
                }
            },
            tooltip: {
                callbacks: {
                    label: function (context: any) {
                        const label = context.label || '';
                        const value = context.parsed;
                        const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
                        const percentage = ((value / total) * 100).toFixed(1);
                        return `${label}: ${value} (${percentage}%)`;
                    }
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
            <Pie data={chartData} options={options} />
        </BaseChart>
    );
};

// PieChart Settings Component
const PieChartSettings = () => {
    const { actions: { setProp }, data } = useNode((node) => ({
        data: node.data.props.data
    }));

    const updateColors = (index: number, color: string) => {
        setProp((props: any) => {
            const newData = { ...props.data };
            if (!newData.datasets[0].backgroundColor) {
                newData.datasets[0].backgroundColor = DEFAULT_COLORS.slice(0, newData.labels.length);
            }
            if (Array.isArray(newData.datasets[0].backgroundColor)) {
                newData.datasets[0].backgroundColor[index] = color;
            }
            props.data = newData;
        });
    };

    return (
        <>
            <BaseChartSettings chartType="pie" />

            <div className="mt-4">
                <Accordion variant="light" itemClasses={{
                    title: "text-sm text-default-600 font-bold",
                    trigger: "py-3"
                }} showDivider={false}>
                    <AccordionItem key="colors" aria-label="segment-colors" title="Segment Colors">
                        <div className="space-y-2">
                            {data.labels.map((label: string, index: number) => (
                                <div key={index} className="flex items-center gap-2">
                                    <div
                                        className="w-4 h-4 rounded border"
                                        style={{
                                            backgroundColor: data.datasets[0]?.backgroundColor?.[index] || DEFAULT_COLORS[index] || '#000000'
                                        }}
                                    />
                                    <span className="text-sm flex-1">{label}</span>
                                    <input
                                        type="color"
                                        value={data.datasets[0]?.backgroundColor?.[index] || DEFAULT_COLORS[index] || '#000000'}
                                        onChange={(e) => updateColors(index, e.target.value)}
                                        className="w-8 h-8 rounded border cursor-pointer"
                                    />
                                </div>
                            ))}
                        </div>
                    </AccordionItem>
                </Accordion>
            </div>
        </>
    );
};

// Craft.js Configuration
PieChart.craft = {
    props: {
        data: {
            labels: ["Red", "Blue", "Yellow", "Green", "Purple"],
            datasets: [{
                label: "Dataset 1",
                data: [12, 19, 3, 5, 2],
                backgroundColor: DEFAULT_COLORS.slice(0, 5),
                borderColor: "#ffffff",
                borderWidth: 2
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
        displayName: "Pie Chart"
    },
    related: {
        settings: PieChartSettings
    },
    rules: {
        canDrop: (targetNode: any) => {
            return targetNode?.data?.type?.craft?.custom?.displayName === 'Page' ||
                targetNode?.data?.custom?.displayName === 'Page' ||
                targetNode?.data?.displayName === 'Page';
        }
    }
};

export default PieChart;
