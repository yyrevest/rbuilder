import axios from "axios";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
    const host = process.env.METABASE_HOST;
    const sessionToken = request.headers.get("X-Metabase-Session");
    const queryObject = await request.json();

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

    if (!queryObject || !queryObject.query) {
        return NextResponse.json(
            { error: "Query object is missing or invalid." },
            { status: 400 }
        );
    }

    try {
        const response = await axios.post(`${host}/api/dataset`, queryObject, {
            headers: {
                "X-Metabase-Session": sessionToken,
                "Content-Type": "application/json",
            },
        });

        if (response.data.error) {
            console.error("Metabase Raw Query Response - Error:", response.data.error);
        }

        // Return both rows and columns for aggregated queries
        return NextResponse.json({
            rows: response.data.data.rows,
            columns: response.data.data.cols?.map((col: any) => col.display_name || col.name) || []
        });
    } catch (error: any) {
        console.error("Metabase dataset API error:", error.response?.data || error.message);
        return NextResponse.json(
            { error: "Failed to fetch model data from Metabase.", details: error.response?.data || error.message },
            { status: error.response?.status || 500 }
        );
    }
}
