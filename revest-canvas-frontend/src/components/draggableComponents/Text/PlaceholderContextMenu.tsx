"use client";

import { getToolbarStyle, ToolbarStyleKey } from "../../../config/toolbarStyles";
import React, { memo, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { RiDeleteBin6Line } from "react-icons/ri";

interface PlaceholderContextMenuProps {
    position: { x: number; y: number };
    placeholderId: string | null;
    onDelete: () => void;
    onClose: () => void;
    toolbarStyle: ToolbarStyleKey;
}

const PlaceholderContextMenu = memo(({ 
    position, 
    placeholderId, 
    onDelete, 
    onClose, 
    toolbarStyle 
}: PlaceholderContextMenuProps) => {
    const style = getToolbarStyle(toolbarStyle);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                onClose();
            }
        };

        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [onClose]);

    const menuContent = (
        <div
            ref={menuRef}
            className="fixed z-[100001] rounded-lg shadow-xl border backdrop-blur-sm"
            style={{
                left: `${position.x}px`,
                top: `${position.y}px`,
                background: style.background,
                boxShadow: style.shadow,
                borderColor: style.borderColor,
                color: style.textColor,
                minWidth: '150px'
            }}
            onClick={(e) => e.stopPropagation()}
        >
            <div className="py-1">
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onDelete();
                    }}
                    className="w-full px-4 py-2 text-left text-sm hover:bg-white/20 transition-colors flex items-center gap-2"
                    style={{ color: style.textColor }}
                >
                    <RiDeleteBin6Line className="text-sm" />
                    <span>Delete</span>
                </button>
            </div>
        </div>
    );

    if (typeof window !== 'undefined') {
        return createPortal(menuContent, document.body);
    }
    
    return null;
});

PlaceholderContextMenu.displayName = 'PlaceholderContextMenu';

export default PlaceholderContextMenu;

