import axios from "axios";

const getMetabaseSessionToken = async (): Promise<string | null> => {
    try {
        const response = await axios.post(`/api/metabase/session`);
        return response.data.id;
    } catch (error) {
        console.error("Failed to authenticate with Metabase via proxy:", error);
        return null;
    }
};

export interface MetabaseModel {
    id: number;
    name: string;
    type: string;
    database_id: number;
    creator: {
        id: number;
        email: string;
    };
    created_at: string;
}

export const getMetabaseModels = async (): Promise<MetabaseModel[]> => {
    const sessionToken = await getMetabaseSessionToken();
    if (!sessionToken) {
        return [];
    }

    try {
        const response = await axios.get(`/api/metabase/models`, {
            headers: {
                "X-Metabase-Session": sessionToken,
            },
        });
        const models = response.data.filter((card: MetabaseModel) => card.type === 'model');
        return models;
    } catch (error) {
        console.error("Failed to fetch Metabase models via proxy:", error);
        return [];
    }
};

export interface MetabaseQueryResult {
    rows: any[][];
    columns?: string[];
}

export const getMetabaseModelData = async (
    model: MetabaseModel,
    filters?: any[],
    limit?: number | null,
    aggregation?: any[],
    groupBy?: any[]
): Promise<MetabaseQueryResult> => {
    const sessionToken = await getMetabaseSessionToken();
    if (!sessionToken) {
        return { rows: [], columns: [] };
    }

    try {
        const response = await axios.post(`/api/metabase/query`,
            {
                cardId: model.id,
                databaseId: model.database_id,
                filters,
                limit: limit !== null && limit !== undefined ? limit : undefined,
                aggregation,
                groupBy
            },
            {
                headers: {
                    "X-Metabase-Session": sessionToken,
                },
            }
        );
        // Handle both old format (array) and new format (object with rows/columns)
        if (Array.isArray(response.data)) {
            return { rows: response.data, columns: [] };
        }
        return response.data;
    } catch (error) {
        console.error(`Failed to fetch data for Metabase model ${model.id} via proxy:`, error);
        return { rows: [], columns: [] };
    }
};

export const getMetabaseModelMetadata = async (modelId: string): Promise<any> => {
    const sessionToken = await getMetabaseSessionToken();
    if (!sessionToken) {
        return null;
    }

    try {
        const response = await axios.get(`/api/metabase/metadata?cardId=${modelId}`, {
            headers: {
                "X-Metabase-Session": sessionToken,
            },
        });
        return response.data;
    } catch (error) {
        console.error(`Failed to fetch metadata for Metabase model ${modelId} via proxy:`, error);
        return null;
    }
};

export const getMetabaseDataFromRawQuery = async (queryObject: any): Promise<MetabaseQueryResult> => {
    const sessionToken = await getMetabaseSessionToken();
    if (!sessionToken) {
        return { rows: [], columns: [] };
    }

    try {
        const response = await axios.post(`/api/metabase/raw-query`,
            queryObject,
            {
                headers: {
                    "X-Metabase-Session": sessionToken,
                },
            }
        );
        // Handle both old format (array) and new format (object with rows/columns)
        if (Array.isArray(response.data)) {
            return { rows: response.data, columns: [] };
        }
        return response.data;
    } catch (error) {
        console.error(`Failed to fetch data from raw query via proxy:`, error);
        return { rows: [], columns: [] };
    }
};
