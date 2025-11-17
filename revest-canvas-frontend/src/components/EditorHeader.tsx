"use client";

import { useEditor } from "@craftjs/core";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { IoDocumentTextOutline, IoSaveOutline, IoCheckmarkCircle, IoAlertCircle, IoDocumentText } from "react-icons/io5";
import { saveTemplateToAPI, getTemplateByName, updateTemplateToAPI } from "../utils/templates";
import { StyledPopup } from "./shared/StyledPopup";
import { getToolbarStyle } from "../config/toolbarStyles";
import { generatePDF } from "../utils/pdfGenerator";

const EditorHeader: React.FC = () => {
  const { query } = useEditor();
  const router = useRouter();
  const searchParams = useSearchParams();
  const toolbarStyle = getToolbarStyle("gradient");
  const [documentName, setDocumentName] = useState<string>("Untitled Document");
  const [isSaving, setIsSaving] = useState(false);
  const [alertMessage, setAlertMessage] = useState<string>("");
  const [alertType, setAlertType] = useState<'success' | 'error' | null>(null);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [currentTemplateId, setCurrentTemplateId] = useState<string | null>(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  // Initialize from URL on mount
  useEffect(() => {
    const templateIdFromUrl = searchParams.get('template');
    if (templateIdFromUrl) {
      setCurrentTemplateId(templateIdFromUrl);
    }
  }, [searchParams]);

  // Get document name from the editor state using subscription
  const { documentName: editorDocumentName } = useEditor((state) => {
    try {
      const nodes = state.nodes;
      // Find the Document node (usually the root)
      const documentNode = Object.values(nodes).find(
        (node: any) => node?.data?.custom?.displayName === 'Document'
      );

      return {
        documentName: documentNode?.data?.props?.documentName || 'Untitled Document'
      };
    } catch (error) {
      console.error('Error getting document name:', error);
      return { documentName: 'Untitled Document' };
    }
  });

  // Update document name when editor state changes
  useEffect(() => {
    if (editorDocumentName) {
      setDocumentName(editorDocumentName);
    }
  }, [editorDocumentName]);

  // Helper function to update URL with template ID
  const updateUrlWithTemplateId = (templateId: string, forceUpdate = false) => {
    const currentTemplateId = searchParams.get('template');
    // Update URL if template ID changed or if forced
    if (forceUpdate || currentTemplateId !== templateId) {
      const params = new URLSearchParams(searchParams.toString());
      params.set('template', templateId);
      router.replace(`?${params.toString()}`, { scroll: false });
    }
  };

  // Helper function to clear template from URL
  const clearTemplateFromUrl = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('template');
    const newUrl = params.toString() ? `?${params.toString()}` : window.location.pathname;
    router.replace(newUrl, { scroll: false });
  };

  // Listen for template loaded events to track current template
  useEffect(() => {
    const handleTemplateLoaded = (event: CustomEvent) => {
      const { templateId, templateName } = event.detail;
      setCurrentTemplateId(templateId);
      // Update URL with template ID
      updateUrlWithTemplateId(templateId);
      // Update document name if it's different
      if (templateName && templateName !== documentName) {
        setDocumentName(templateName);
      }
    };

    const handleTemplateDeleted = (event: CustomEvent) => {
      const { templateId } = event.detail;
      // If the deleted template is the one we're currently working on, clear it
      if (templateId === currentTemplateId || templateId === searchParams.get('template')) {
        setCurrentTemplateId(null);
        clearTemplateFromUrl();
      }
    };

    const handleTemplateCleared = () => {
      // Clear template tracking when template is cleared
      setCurrentTemplateId(null);
      clearTemplateFromUrl();
    };

    window.addEventListener('templateLoaded', handleTemplateLoaded as EventListener);
    window.addEventListener('templateDeleted', handleTemplateDeleted as EventListener);
    window.addEventListener('templateCleared', handleTemplateCleared as EventListener);
    return () => {
      window.removeEventListener('templateLoaded', handleTemplateLoaded as EventListener);
      window.removeEventListener('templateDeleted', handleTemplateDeleted as EventListener);
      window.removeEventListener('templateCleared', handleTemplateCleared as EventListener);
    };
  }, [documentName, searchParams, router, currentTemplateId]);

  const handleSave = async () => {
    try {
      setIsSaving(true);

      // Get the current editor state
      const serializedNodes = query.serialize();

      // Parse the serialized data to get the actual components
      let componentsData;
      try {
        componentsData = JSON.parse(serializedNodes);
      } catch (error) {
        console.error('Failed to parse serialized nodes:', error);
        componentsData = {};
      }

      const templateName = documentName || 'Untitled Template';
      let result;
      let isUpdate = false;
      let templateIdToUse: string | null = null;

      // Priority 1: Check if template with this name already exists (by name)
      const existingTemplateByName = await getTemplateByName(templateName);
      
      if (existingTemplateByName) {
        // Template with this name exists, update it
        templateIdToUse = existingTemplateByName.template_id;
        isUpdate = true;
        // Update currentTemplateId to track this template
        setCurrentTemplateId(templateIdToUse);
        // Update URL immediately if template ID changed
        if (existingTemplateByName.template_id !== currentTemplateId) {
          updateUrlWithTemplateId(existingTemplateByName.template_id, true);
        }
      } else if (currentTemplateId) {
        // No template with this name exists, but we have a current template ID
        // This means the name was changed, so update the current template with new name
        templateIdToUse = currentTemplateId;
        isUpdate = true;
      }

      if (isUpdate && templateIdToUse) {
        // Update existing template (even if name changed)
        const updateRequest = {
          template_name: templateName,
          user_id: "default_user",
          data: [
            {
              page: 1,
              components: componentsData
            }
          ]
        };

        result = await updateTemplateToAPI(templateIdToUse, updateRequest);
        setCurrentTemplateId(templateIdToUse);
        // Update URL with template ID (force update to ensure URL is in sync after name change)
        updateUrlWithTemplateId(templateIdToUse, true);
      } else {
        // Create new template
        const sanitizedName = templateName.toLowerCase().replace(/[^a-z0-9]/g, '-');
        const templateId = `${sanitizedName}-${Date.now()}`;

        const templateRequest = {
          template_name: templateName,
          template_id: templateId,
          user_id: "default_user",
          data: [
            {
              page: 1,
              components: componentsData
            }
          ]
        };

        result = await saveTemplateToAPI(templateRequest);
        if (result.success && result.template_id) {
          setCurrentTemplateId(result.template_id);
          // Update URL with template ID
          updateUrlWithTemplateId(result.template_id);
        }
      }

      if (result.success) {
        setAlertType('success');
        setAlertMessage(isUpdate ? 'Template updated successfully!' : 'Template saved successfully!');
        setIsAlertOpen(true);
        
        // Dispatch event to reload templates list
        window.dispatchEvent(new CustomEvent('templateSaved'));
      } else {
        setAlertType('error');
        setAlertMessage(result.message || 'Failed to save template');
        setIsAlertOpen(true);
      }
    } catch (error) {
      // Error is already handled in saveTemplateToAPI, but catch any unexpected errors
      setAlertType('error');
      setAlertMessage(error instanceof Error ? error.message : 'Failed to save template');
      setIsAlertOpen(true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAsPDF = async () => {
    try {
      setIsGeneratingPDF(true);
      
      // Generate PDF with document name as filename
      const filename = `${documentName || 'document'}.pdf`;
      await generatePDF({
        filename: filename,
        quality: 1,
        scale: 2,
        query: query
      });

      // Show success message
      setAlertType('success');
      setAlertMessage('PDF generated successfully!');
      setIsAlertOpen(true);
    } catch (error) {
      console.error('Error generating PDF:', error);
      setAlertType('error');
      setAlertMessage(error instanceof Error ? error.message : 'Failed to generate PDF');
      setIsAlertOpen(true);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  return (
    <div
      className="h-12 flex items-center justify-between px-4 border-b backdrop-blur-sm"
      style={{
        background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
        boxShadow: "0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)",
        borderColor: "rgba(0, 0, 0, 0.08)",
      }}
    >
      {/* Document Name */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div
          className="p-1.5 rounded-lg flex items-center justify-center"
          style={{
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            boxShadow: "0 2px 4px rgba(102, 126, 234, 0.2)",
          }}
        >
          <IoDocumentTextOutline className="text-white text-base" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-base font-semibold text-gray-800 truncate">
            {documentName || 'Untitled Document'}
          </h1>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2">
        <button
          onClick={handleSaveAsPDF}
          disabled={isGeneratingPDF}
          className="flex items-center gap-1.5 px-3 py-1.5 text-white text-sm font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105"
          style={{
            background: "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)",
            boxShadow: "0 2px 8px rgba(239, 68, 68, 0.25)",
          }}
          onMouseEnter={(e) => {
            if (!isGeneratingPDF) {
              e.currentTarget.style.background = "linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(239, 68, 68, 0.35)";
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)";
            e.currentTarget.style.boxShadow = "0 2px 8px rgba(239, 68, 68, 0.25)";
          }}
        >
          {isGeneratingPDF ? (
            <>
              <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Generating...</span>
            </>
          ) : (
            <>
              <IoDocumentText className="text-base" />
              <span>Save as PDF</span>
            </>
          )}
        </button>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-1.5 px-3 py-1.5 text-white text-sm font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105"
          style={{
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            boxShadow: "0 2px 8px rgba(102, 126, 234, 0.25)",
          }}
          onMouseEnter={(e) => {
            if (!isSaving) {
              e.currentTarget.style.background = "linear-gradient(135deg, #5a67d8 0%, #6b46c1 100%)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(102, 126, 234, 0.35)";
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "linear-gradient(135deg, #667eea 0%, #764ba2 100%)";
            e.currentTarget.style.boxShadow = "0 2px 8px rgba(102, 126, 234, 0.25)";
          }}
        >
          {isSaving ? (
            <>
              <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <IoSaveOutline className="text-base" />
              <span>{currentTemplateId ? 'Update Template' : 'Save Template'}</span>
            </>
          )}
        </button>
      </div>

      {/* Alert Popup */}
      <StyledPopup
        isOpen={isAlertOpen}
        onClose={() => setIsAlertOpen(false)}
        title={alertType === 'success' ? 'Success' : 'Error'}
        width="auto"
        maxWidth="500px"
        height="auto"
        maxHeight="300px"
      >
        <div className="p-4">
          <div className="flex items-start gap-3">
            {alertType === 'success' ? (
              <IoCheckmarkCircle className="text-3xl text-green-500 flex-shrink-0 mt-1" />
            ) : (
              <IoAlertCircle className="text-3xl text-red-500 flex-shrink-0 mt-1" />
            )}
            <p className="text-white/90 text-lg leading-relaxed">{alertMessage}</p>
          </div>
        </div>
      </StyledPopup>
    </div>
  );
};

export default EditorHeader;

