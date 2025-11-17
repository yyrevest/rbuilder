import axios from "axios";
import { NextResponse } from "next/server";

export async function POST() {
    const host = process.env.METABASE_HOST;
    const username = process.env.METABASE_USERNAME;
    const password = process.env.METABASE_PASSWORD;

    if (!host || !username || !password) {
        return NextResponse.json(
            { error: "Metabase credentials are not configured on the server." },
            { status: 500 }
        );
    }

    try {
        const response = await axios.post(`${host}/api/session`, {
            username,
            password,
        });
        return NextResponse.json(response.data);
    } catch (error: any) {
        console.error("Metabase session API error:", error.response?.data || error.message);
        return NextResponse.json(
            { error: "Failed to authenticate with Metabase." },
            { status: error.response?.status || 500 }
        );
    }
}
