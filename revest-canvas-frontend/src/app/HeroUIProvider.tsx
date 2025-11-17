"use client";

import { HeroUIProvider as HeroUI } from "@heroui/react";

export default function HeroUIProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <HeroUI>
            {children}
        </HeroUI>
    );
}
