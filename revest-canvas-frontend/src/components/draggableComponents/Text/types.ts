import { ToolbarStyleKey } from "../../../config/toolbarStyles";

export interface Placeholder {
    id: string;
    text: string;
    promptDescription: string;
    isModified: boolean;
    sql_query?: string;
    actual_value?: string | number | boolean;
}

export interface TextProps {
    text: string;
    fontSize: number;
    align: "left" | "center" | "right";
    weight: 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;
    mt: number;
    mr: number;
    mb: number;
    ml: number;
    color: string;
    placeholders: Placeholder[];
    toolbarStyle?: ToolbarStyleKey;
}

