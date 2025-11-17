"use client";

import { useEditor } from "@craftjs/core";
import React, { useEffect, useState } from "react";
import { IoDocumentTextOutline, IoTrashOutline, IoReloadOutline } from "react-icons/io5";
import { deleteTemplate, loadTemplatesFromAPI, Template } from "../utils/templates";

const TemplatesTab: React.FC = () => {
  const { actions } = useEditor();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadTemplates = async () => {
    setLoading(true);
    setError(null);
    const result = await loadTemplatesFromAPI();
    if (result.success && result.templates) {
      setTemplates(result.templates);
    } else {
      setError(result.message);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadTemplates();

    // Listen for template save events to reload templates
    const handleTemplateSaved = () => {
      loadTemplates();
    };

    window.addEventListener('templateSaved', handleTemplateSaved);
    return () => {
      window.removeEventListener('templateSaved', handleTemplateSaved);
    };
  }, []);

  const handleLoadTemplate = async (template: Template) => {
    try {
      // Get the first page's components (usually page 1)
      const firstPage = template.data && template.data.length > 0 ? template.data[0] : null;
      
      if (!firstPage || !firstPage.components) {
        console.error('Template has no components to load');
        setError('Template has no components to load');
        return;
      }

      // Components from the template are already in the format that CraftJS expects
      // They should be a serialized JSON string or an object/array of nodes
      let componentsData = firstPage.components;
      
      // If components is already a string (serialized), use it directly
      // Otherwise, serialize it to JSON string
      let serializedData: string;
      
      if (typeof componentsData === 'string') {
        // Already serialized, use as-is
        serializedData = componentsData;
      } else {
        // Need to serialize the object/array
        serializedData = JSON.stringify(componentsData);
      }

      // Load template into editor using deserialize
      // This will replace the current editor state with the template
      actions.deserialize(serializedData);

      // Dispatch event to notify EditorHeader about the loaded template
      window.dispatchEvent(new CustomEvent('templateLoaded', { 
        detail: { templateId: template.template_id, templateName: template.template_name } 
      }));

      console.log('✅ Template loaded successfully:', template.template_name);
      setError(null); // Clear any previous errors
    } catch (error) {
      console.error('❌ Failed to load template:', error);
      setError('Failed to load template. Please try again.');
    }
  };

  const handleDeleteTemplate = async (templateId: string, event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent loading the template when clicking delete
    
    if (!confirm('Are you sure you want to delete this template?')) {
      return;
    }

    setDeletingId(templateId);
    const result = await deleteTemplate(templateId);
    
    if (result.success) {
      // Remove from local state
      setTemplates(templates.filter(t => t.template_id !== templateId));
      
      // Dispatch event to notify EditorHeader about the deleted template
      window.dispatchEvent(new CustomEvent('templateDeleted', { 
        detail: { templateId } 
      }));
    } else {
      setError(result.message);
    }
    
    setDeletingId(null);
  };

  if (loading) {
    return (
      <div className="flex-1 overflow-y-auto revest-scrollbar">
        <div className="p-4">
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-white/20 to-white/10 rounded-2xl flex items-center justify-center animate-pulse">
                <IoDocumentTextOutline className="text-white/60 text-xl" />
              </div>
              <p className="text-sm text-white/60">Loading templates...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error && templates.length === 0) {
    return (
      <div className="flex-1 overflow-y-auto revest-scrollbar">
        <div className="p-4">
          <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4 mb-4">
            <p className="text-sm text-red-200">{error}</p>
          </div>
          <button
            onClick={loadTemplates}
            className="w-full px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2"
          >
            <IoReloadOutline className="text-sm" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto revest-scrollbar">
      <div className="p-4 space-y-3">
        {/* Header with refresh button */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-white/80 uppercase tracking-wider">
              Saved Templates
            </h3>
            <p className="text-xs text-white/60 mt-1">
              {templates.length} template{templates.length !== 1 ? 's' : ''} available
            </p>
          </div>
          <button
            onClick={loadTemplates}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-all duration-200"
            title="Refresh templates"
          >
            <IoReloadOutline className="text-sm" />
          </button>
        </div>

        {/* Error message (if any) */}
        {error && (
          <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-3">
            <p className="text-xs text-red-200">{error}</p>
          </div>
        )}

        {/* Templates list */}
        {templates.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-white/20 to-white/10 rounded-2xl flex items-center justify-center">
              <IoDocumentTextOutline className="text-white/60 text-xl" />
            </div>
            <h4 className="text-sm font-medium text-white/80 mb-2">No Templates Found</h4>
            <p className="text-xs text-white/60 leading-relaxed">
              Save your first template from the topbar<br />
              to see it here
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {templates.map((template) => (
              <div
                key={template.template_id}
                className="cursor-pointer transition-all duration-200 hover:scale-[1.02] hover:shadow-lg group"
                style={{
                  background: "linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)",
                  backdropFilter: "blur(10px)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "8px"
                }}
                onClick={() => handleLoadTemplate(template)}
              >
                <div className="p-3">
                  <div className="flex items-start gap-3">
                    <div
                      className="p-2 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{
                        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                        color: "white"
                      }}
                    >
                      <IoDocumentTextOutline className="text-lg" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-white truncate">{template.template_name}</h4>
                      <p className="text-xs text-gray-300 mt-1">
                        {template.data?.length || 0} page{template.data?.length !== 1 ? 's' : ''}
                      </p>
                      {template.updatedAt && (
                        <p className="text-xs text-gray-400 mt-1">
                          Updated {new Date(template.updatedAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={(e) => handleDeleteTemplate(template.template_id, e)}
                      disabled={deletingId === template.template_id}
                      className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 hover:text-red-200 transition-all duration-200 flex-shrink-0 disabled:opacity-50"
                      title="Delete template"
                    >
                      {deletingId === template.template_id ? (
                        <div className="w-4 h-4 border-2 border-red-300 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <IoTrashOutline className="text-sm" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TemplatesTab;

