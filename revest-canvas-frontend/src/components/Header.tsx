"use client";

import React from "react";

export const Header: React.FC = () => {
    return (
        <header className="w-full px-4 py-2 flex items-center justify-between bg-white shadow border-b sticky top-0 z-50">
            <span className="font-bold text-lg">Revest Canvas</span>
        </header>
    );
};

export default Header;
