import axios from "axios";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
    const host = process.env.METABASE_HOST;
    const sessionToken = request.headers.get("X-Metabase-Session");
    const { cardId, databaseId, filters, limit, aggregation, groupBy } = await request.json();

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

    if (!cardId || !databaseId) {
        return NextResponse.json(
            { error: "Card ID or Database ID is missing." },
            { status: 400 }
        );
    }

    // Standard single-stage query
    // Note: Filters on aggregated columns are handled client-side after fetching
    const query: any = {
        type: 'query',
        query: {
            'source-table': `card__${cardId}`
        },
        database: databaseId,
    };

    // Apply aggregation if provided
    if (aggregation && Array.isArray(aggregation) && aggregation.length > 0) {
        query.query.aggregation = aggregation;
    } else {
        // Default limit if no aggregation
        query.query.limit = limit || 10;
    }

    // Apply limit even with aggregation (for row limit feature)
    if (limit !== undefined && limit !== null) {
        query.query.limit = limit;
    }

    // Apply group by if provided
    if (groupBy && Array.isArray(groupBy) && groupBy.length > 0) {
        query.query.breakout = groupBy;
    }

    // Apply filters if provided
    if (filters && Array.isArray(filters) && filters.length > 0) {
        // If multiple filters, combine them with "and"
        if (filters.length === 1) {
            query.query.filter = filters[0];
        } else {
            query.query.filter = ["and", ...filters];
        }
    }

    // Debug logging
    console.log("Metabase Query Request:", JSON.stringify(query, null, 2));

    try {
        const response = await axios.post(`${host}/api/dataset`, query, {
            headers: {
                "X-Metabase-Session": sessionToken,
                "Content-Type": "application/json",
            },
        });
        // Return both rows and columns for aggregated queries
        return NextResponse.json({
            rows: response.data.data.rows,
            columns: response.data.data.cols?.map((col: any) => col.display_name || col.name) || []
        });
    } catch (error: any) {
        console.error("Metabase dataset API error:", error.response?.data || error.message);
        return NextResponse.json(
            { error: "Failed to fetch model data from Metabase." },
            { status: error.response?.status || 500 }
        );
    }
}
