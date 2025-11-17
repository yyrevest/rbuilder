import React from "react";

// Types
export interface SettingSliderProps {
    label: string;
    value: number;
    onChange: (value: number | number[]) => void;
    minValue?: number;
    maxValue?: number;
    step?: number;
    className?: string;
}

// Unified SettingSlider Component
export const SettingSlider: React.FC<SettingSliderProps> = ({
    label,
    value,
    onChange,
    minValue = 0,
    maxValue = 100,
    step = 1,
    className = ""
}) => {
    return (
        <div className={`mb-4 ${className}`}>
            <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium text-white/90">{label}</label>
                <span className="text-sm text-white/70">{value}</span>
            </div>
            <input
                type="range"
                min={minValue}
                max={maxValue}
                step={step}
                value={value}
                onChange={(e) => onChange(Number(e.target.value))}
                className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer slider-thumb"
                style={{
                    background: `linear-gradient(to right, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0.8) ${((value - minValue) / (maxValue - minValue)) * 100}%, rgba(255,255,255,0.2) ${((value - minValue) / (maxValue - minValue)) * 100}%, rgba(255,255,255,0.2) 100%)`
                }}
            />
        </div>
    );
};

// Utility Functions
export const updateProp = (setProp: any, propName: string, minValue?: number, maxValue?: number) => (value: number | number[]) => {
    const numValue = Array.isArray(value) ? value[0] : value;

    // Validate the value
    if (typeof numValue !== 'number' || isNaN(numValue)) {
        if (process.env.NODE_ENV === 'development') {
            console.warn(`Invalid value for ${propName}:`, numValue);
        }
        return;
    }

    if (minValue !== undefined && numValue < minValue) {
        if (process.env.NODE_ENV === 'development') {
            console.warn(`Value for ${propName} below minimum:`, numValue, '<', minValue);
        }
        return;
    }

    if (maxValue !== undefined && numValue > maxValue) {
        if (process.env.NODE_ENV === 'development') {
            console.warn(`Value for ${propName} above maximum:`, numValue, '>', maxValue);
        }
        return;
    }

    setProp((props: any) => {
        props[propName] = numValue;
    });
};
