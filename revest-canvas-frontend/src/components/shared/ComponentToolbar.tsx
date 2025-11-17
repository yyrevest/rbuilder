"use client";

import React from "react";
import { IoMoveSharp, IoSettingsOutline } from "react-icons/io5";
import { RiDeleteBin6Line } from "react-icons/ri";
import { getToolbarStyle, ToolbarStyleKey } from "../../config/toolbarStyles";

interface ComponentToolbarProps {
    displayName: string;
    isActive: boolean;
    onMove: (ref: HTMLSpanElement | null) => void;
    onDelete?: () => void;
    canDelete?: boolean;
    toolbarStyle?: ToolbarStyleKey;
    className?: string;
    extraActions?: React.ReactNode;
}

/**
 * Shared toolbar component for all craft components
 * Provides consistent styling and behavior across the application
 */
export const ComponentToolbar: React.FC<ComponentToolbarProps> = ({
    displayName,
    isActive,
    onMove,
    onDelete,
    canDelete = true,
    toolbarStyle = "gradient",
    className = "",
    extraActions
}) => {
    const style = getToolbarStyle(toolbarStyle);

    if (!isActive) return null;

    return (
        <div
            className={`absolute z-40 flex items-center gap-1 px-2 py-1 text-xs rounded-md shadow-lg border backdrop-blur-sm transition-all duration-200 hover:shadow-xl ${className}`}
            style={{
                top: -4,
                right: -4,
                height: "28px",
                background: style.background,
                boxShadow: style.shadow,
                borderColor: style.borderColor,
                color: style.textColor,
                minWidth: "fit-content"
            }}
        >
            <div className="flex items-center gap-1">
                <div
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: style.textColor, opacity: 0.8 }}
                ></div>
                <span className="font-medium text-xs" style={{ color: style.textColor }}>
                    {displayName}
                </span>
            </div>

            <div className="flex items-center gap-1 pl-1 border-l" style={{ borderColor: style.borderColor }}>
                {extraActions}
                <span
                    className="p-1 rounded cursor-pointer transition-colors duration-150 hover:bg-white/20"
                    style={{ backgroundColor: "rgba(255, 255, 255, 0.1)" }}
                    title="Open settings"
                    onClick={(e) => {
                        e.stopPropagation();
                        window.dispatchEvent(new CustomEvent('openComponentSettings'));
                    }}
                >
                    <IoSettingsOutline className="text-xs" />
                </span>
                <span
                    ref={onMove}
                    className="p-1 rounded cursor-move transition-colors duration-150 hover:bg-white/20"
                    style={{ backgroundColor: "rgba(255, 255, 255, 0.1)" }}
                    title="Move component"
                >
                    <IoMoveSharp className="text-xs" />
                </span>

                {canDelete && onDelete && (
                    <span
                        className="p-1 rounded cursor-pointer transition-colors duration-150 hover:bg-red-500/30"
                        style={{ backgroundColor: "rgba(239, 68, 68, 0.2)" }}
                        title="Delete component"
                        onClick={onDelete}
                    >
                        <RiDeleteBin6Line className="text-xs" />
                    </span>
                )}
            </div>
        </div>
    );
};
