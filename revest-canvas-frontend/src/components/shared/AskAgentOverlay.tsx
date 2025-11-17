"use client";

import React, { useEffect, useRef, useState } from "react";
import { FaRegPaperPlane, FaRobot } from "react-icons/fa";
import { IoClose } from "react-icons/io5";
import { getToolbarStyle, type ToolbarStyleKey } from "../../config/toolbarStyles";

interface AskAgentOverlayProps {
    show: boolean;
    defaultValue?: string;
    onSend: (value: string) => void;
    onClose: () => void;
    styleKey?: ToolbarStyleKey;
    autoFocus?: boolean;
    className?: string;
    topOffsetPx?: number;
    minWidthPx?: number;
    animationDurationMs?: number;
}

export const AskAgentOverlay: React.FC<AskAgentOverlayProps> = ({
    show,
    defaultValue = "",
    onSend,
    onClose,
    styleKey = "gradient",
    autoFocus = true,
    className = "",
    topOffsetPx = -48,
    minWidthPx = 260,
    animationDurationMs = 180
}) => {
    const style = getToolbarStyle(styleKey);
    const [value, setValue] = useState(defaultValue);
    const inputRef = useRef<HTMLInputElement | null>(null);

    // Animation mount/unmount control
    const [rendered, setRendered] = useState(show);
    const [phase, setPhase] = useState<"enter" | "idle" | "exit">("idle");

    useEffect(() => {
        setValue(defaultValue);
    }, [defaultValue]);

    useEffect(() => {
        if (show) {
            setRendered(true);
            requestAnimationFrame(() => setPhase("enter"));
            const t = setTimeout(() => setPhase("idle"), animationDurationMs);
            return () => clearTimeout(t);
        } else if (rendered) {
            setPhase("exit");
            const t = setTimeout(() => {
                setRendered(false);
                setPhase("idle");
            }, animationDurationMs);
            return () => clearTimeout(t);
        }
    }, [show, animationDurationMs, rendered]);

    if (!rendered) return null;

    const handleSend = () => {
        onSend(value.trim());
        setValue("");
    };

    const opacity = phase === "enter" ? 1 : phase === "exit" ? 0 : show ? 1 : 0;
    const translateY = phase === "enter" ? 0 : phase === "exit" ? -6 : show ? 0 : -6;
    const scale = phase === "enter" ? 1 : phase === "exit" ? 0.98 : show ? 1 : 0.98;

    return (
        <div
            className={`absolute z-50 left-1/2 flex items-center gap-1 px-2 py-1 ${className}`}
            style={{
                top: `${topOffsetPx}px`,
                transform: `translateX(-50%) translateY(${translateY}px) scale(${scale})`,
                transition: `opacity ${animationDurationMs}ms ease, transform ${animationDurationMs}ms ease`,
                opacity,
                minWidth: minWidthPx,
                minHeight: 0,
                background: style.background,
                boxShadow: style.shadow,
                border: `1.25px solid ${style.borderColor}`,
                borderRadius: 7,
                color: style.textColor,
                backdropFilter: "blur(7px)",
                fontWeight: 500,
                fontSize: "0.9rem",
                lineHeight: 1.25,
                alignItems: 'center',
                paddingTop: 3,
                paddingBottom: 3
            }}
            onClick={(e) => e.stopPropagation()}
        >
            <span className="flex items-center justify-center" style={{ color: "#fff", fontSize: '1rem', height: 24 }}>
                <FaRobot />
            </span>
            <input
                ref={inputRef}
                type="text"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Ask agent..."
                style={{
                    flex: 1,
                    border: `1.15px solid ${style.borderColor}`,
                    borderRadius: 5,
                    padding: "4px 8px",
                    outline: "none",
                    fontSize: "0.9rem",
                    background: "rgba(255,255,255,0.13)",
                    fontWeight: 500,
                    color: style.textColor,
                    boxShadow: "0 1px 1px 0 rgba(0,0,0,.01)",
                    marginRight: 2,
                    height: 26
                }}
                autoFocus={autoFocus}
                onKeyDown={(e) => {
                    if (e.key === "Enter") handleSend();
                }}
            />
            <button
                className="transition hover:bg-white/10 flex items-center p-1 rounded focus:outline-none"
                style={{ border: "none", background: "none", color: "#fff", height: 24, minWidth: 24 }}
                onClick={handleSend}
                tabIndex={-1}
                aria-label="Send"
            >
                <FaRegPaperPlane style={{ fontSize: '1rem' }} />
            </button>
            <button
                className="transition hover:bg-blue-200/30 flex items-center p-1 rounded focus:outline-none"
                style={{ border: "none", background: "none", color: style.textColor, height: 24, minWidth: 24 }}
                onClick={onClose}
                tabIndex={-1}
                aria-label="Close"
            >
                <IoClose style={{ fontSize: '1rem' }} />
            </button>
        </div>
    );
};

export default AskAgentOverlay;
