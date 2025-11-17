// Template API utility functions

export interface Template {
  id: string;
  template_id: string;
  template_name: string;
  data: Array<{
    page: number;
    components: any;
  }>;
  createdAt?: string;
  updatedAt?: string;
}

export interface TemplateLoadResponse {
  success: boolean;
  message: string;
  templates?: Template[];
}

export interface TemplateDeleteResponse {
  success: boolean;
  message: string;
}

export interface TemplateSaveRequest {
  template_name: string;
  template_id: string;
  user_id?: string;
  data: Array<{
    page: number;
    components: any;
  }>;
}

export interface TemplateSaveResponse {
  success: boolean;
  message: string;
  template_id?: string;
}

export interface TemplateUpdateRequest {
  template_name: string;
  template_id?: string;
  user_id?: string;
  data: Array<{
    page: number;
    components: any;
  }>;
}

export interface TemplateUpdateResponse {
  success: boolean;
  message: string;
  template_id?: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_TEMPLATE_API_URL || 'http://localhost:3050';

// Function to load templates from API
export const loadTemplatesFromAPI = async (): Promise<TemplateLoadResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/templates`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const responseData = await response.json();

    if (process.env.NODE_ENV === 'development') {
      console.log('📥 Templates loaded successfully:', responseData);
    }

    // Transform API response to match our Template interface
    // The API returns templates nested under data.items
    const templates: Template[] = responseData.data?.items?.map((apiTemplate: any) => ({
      id: apiTemplate._id || apiTemplate.id,
      template_id: apiTemplate.template_id,
      template_name: apiTemplate.template_name,
      data: apiTemplate.data || [],
      createdAt: apiTemplate.createdAt,
      updatedAt: apiTemplate.updatedAt,
    })) || [];

    return {
      success: true,
      message: 'Templates loaded successfully',
      templates,
    };
  } catch (error) {
    console.error('Failed to load templates:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Failed to load templates',
      templates: [],
    };
  }
};

// Function to delete a template
export const deleteTemplate = async (templateId: string): Promise<TemplateDeleteResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/templates/by-id/${templateId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    if (process.env.NODE_ENV === 'development') {
      console.log('🗑️ Template deleted successfully:', templateId);
    }

    return {
      success: true,
      message: 'Template deleted successfully',
    };
  } catch (error) {
    console.error('Failed to delete template:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Failed to delete template',
    };
  }
};

// Function to get template by ID
export const getTemplateById = async (templateId: string): Promise<Template | null> => {
  try {
    const response = await fetch(`${API_BASE_URL}/templates/by-id/${templateId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      // Return null for 404 or other errors instead of throwing
      // This allows the popup to handle the error gracefully
      return null;
    }

    const responseData = await response.json();

    if (responseData.success && responseData.data) {
      const apiTemplate = responseData.data;
      return {
        id: apiTemplate._id || apiTemplate.id,
        template_id: apiTemplate.template_id,
        template_name: apiTemplate.template_name,
        data: apiTemplate.data || [],
        createdAt: apiTemplate.createdAt,
        updatedAt: apiTemplate.updatedAt,
      };
    }

    return null;
  } catch (error) {
    // Network errors or other exceptions are caught here
    // Return null instead of throwing to allow graceful handling
    return null;
  }
};

// Function to get template by name
export const getTemplateByName = async (templateName: string): Promise<Template | null> => {
  try {
    const response = await fetch(`${API_BASE_URL}/templates?template_name=${encodeURIComponent(templateName)}&limit=1`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      return null;
    }

    const responseData = await response.json();

    if (responseData.success && responseData.data?.items?.length > 0) {
      const apiTemplate = responseData.data.items[0];
      return {
        id: apiTemplate._id || apiTemplate.id,
        template_id: apiTemplate.template_id,
        template_name: apiTemplate.template_name,
        data: apiTemplate.data || [],
        createdAt: apiTemplate.createdAt,
        updatedAt: apiTemplate.updatedAt,
      };
    }

    return null;
  } catch (error) {
    console.error('Failed to get template by name:', error);
    return null;
  }
};

// Function to update template by template_id
export const updateTemplateToAPI = async (templateId: string, templateData: TemplateUpdateRequest): Promise<TemplateUpdateResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/templates/by-id/${templateId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(templateData),
    });

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } catch {
        // If JSON parsing fails, use default message
      }
      return {
        success: false,
        message: errorMessage
      };
    }

    const responseData = await response.json();

    if (process.env.NODE_ENV === 'development') {
      console.log('📝 Template updated successfully:', responseData);
    }

    return {
      success: true,
      message: 'Template updated successfully',
      template_id: templateId
    };
  } catch (error) {
    console.error('Failed to update template:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Failed to update template'
    };
  }
};

// Function to save template to API
export const saveTemplateToAPI = async (templateData: TemplateSaveRequest): Promise<TemplateSaveResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/templates`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(templateData),
    });

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } catch {
        // If JSON parsing fails, use default message
      }
      // Return error response instead of throwing to prevent console errors
      return {
        success: false,
        message: errorMessage
      };
    }

    const responseData = await response.json();

    if (process.env.NODE_ENV === 'development') {
      console.log('📤 Template saved successfully:', responseData);
    }

    return {
      success: true,
      message: 'Template saved successfully',
      template_id: templateData.template_id
    };
  } catch (error) {
    console.error('Failed to save template:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Failed to save template'
    };
  }
};

