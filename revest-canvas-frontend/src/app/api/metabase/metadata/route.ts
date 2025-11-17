import axios from "axios";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
    const host = process.env.METABASE_HOST;
    const sessionToken = request.headers.get("X-Metabase-Session");
    const { searchParams } = new URL(request.url);
    const cardId = searchParams.get('cardId');

    if (!host) {
        return NextResponse.json(
            { error: "Metabase host is not configured on the server." },
            { status: 500 }
        );
    }

    if (!sessionToken) {
        return NextResponse.json(
            { error: "Metabase session token is missing." },
            { status: 401 }
        );
    }

    if (!cardId) {
        return NextResponse.json(
            { error: "Card ID is missing." },
            { status: 400 }
        );
    }

    try {
        const response = await axios.get(`${host}/api/card/${cardId}`, {
            headers: {
                "X-Metabase-Session": sessionToken,
                "Content-Type": "application/json",
            },
        });
        return NextResponse.json(response.data);
    } catch (error: any) {
        console.error("Metabase card metadata API error:", error.response?.data || error.message);
        return NextResponse.json(
            { error: "Failed to fetch card metadata from Metabase." },
            { status: error.response?.status || 500 }
        );
    }
}
