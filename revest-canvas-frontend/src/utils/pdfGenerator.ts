import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

/**
 * Options for PDF generation
 */
export interface PDFGenerationOptions {
  filename?: string;
  quality?: number;
  scale?: number;
  query?: any; // Craft.js query object from useEditor
}

/**
 * Helper to apply margins to an element
 */
const applyMargins = (element: HTMLElement, props: any): void => {
  if (props.mt !== undefined) element.style.marginTop = `${props.mt}px`;
  if (props.mr !== undefined) element.style.marginRight = `${props.mr}px`;
  if (props.mb !== undefined) element.style.marginBottom = `${props.mb}px`;
  if (props.ml !== undefined) element.style.marginLeft = `${props.ml}px`;
};

/**
 * Helper to convert percentage width to pixels
 */
const convertPercentageWidth = (width: string | number, parentWidth: number): number => {
  if (typeof width === 'string' && width.includes('%')) {
    return (parentWidth * parseFloat(width)) / 100;
  }
  return typeof width === 'number' ? width : parentWidth;
};

/**
 * Find cloned element in document
 */
const findClonedElement = (clonedDoc: Document, pageElement: HTMLElement): HTMLElement | null => {
  const pageAttr = pageElement.getAttribute('data-page');
  return (pageAttr 
    ? clonedDoc.querySelector(`[data-page="${pageAttr}"]`)
    : clonedDoc.body.firstElementChild) as HTMLElement | null;
};

/**
 * Apply exact dimensions from Craft.js state to cloned document
 */
const applyCraftJsDimensions = (
  clonedDoc: Document, 
  pageElement: HTMLElement, 
  pageNode: any,
  query: any
): void => {
  try {
    const clonedPageElement = findClonedElement(clonedDoc, pageElement);
    if (!clonedPageElement) return;

    const pageProps = pageNode.data.props || {};
    const pageWidth = pageProps.pageWidth || 794;
    const pageHeight = pageProps.pageHeight || 1123;
    const pagePadding = {
      top: pageProps.pt || 20,
      right: pageProps.pr || 20,
      bottom: pageProps.pb || 20,
      left: pageProps.pl || 20
    };

    const contentWidth = pageWidth - pagePadding.left - pagePadding.right;

    // Apply page dimensions
    clonedPageElement.style.width = `${pageWidth}px`;
    clonedPageElement.style.height = `${pageHeight}px`;
    clonedPageElement.style.padding = `${pagePadding.top}px ${pagePadding.right}px ${pagePadding.bottom}px ${pagePadding.left}px`;
    clonedPageElement.style.backgroundColor = pageProps.backgroundColor || '#ffffff';

    const processComponent = (componentId: string, parentWidth: number, parentElement: HTMLElement): number => {
      try {
        const componentNode = query.node(componentId).get();
        if (!componentNode) return parentWidth;

        const componentProps = componentNode.data.props || {};
        const displayName = componentNode.data.custom?.displayName || componentNode.data.name || '';

        // Find the component's element directly by its unique Craft.js node ID
        // This is far more reliable than relying on DOM order
        const componentElement = clonedDoc.querySelector(`[data-id="${componentId}"]`) as HTMLElement | null;

        if (!componentElement) {
          // If the element is not found, log a warning but continue processing children
          // as they might be nested within other structures
          console.warn(`Could not find DOM element for component ID: ${componentId} (${displayName})`);
          const childIds = componentNode.data.nodes || [];
          childIds.forEach((childId: string) => {
            processComponent(childId, parentWidth, parentElement);
          });
          return parentWidth;
        }

        let currentWidth = parentWidth;

        // Apply component-specific dimensions
        if (displayName === 'Table') {
          const pixelWidth = (parentWidth * (componentProps.width || 100)) / 100;
          componentElement.style.width = `${pixelWidth}px`;
          componentElement.style.maxWidth = `${pixelWidth}px`;
          componentElement.style.minWidth = `${pixelWidth}px`;
          applyMargins(componentElement, componentProps);
          currentWidth = pixelWidth;
        } else if (displayName === 'Text' || displayName === 'Image') {
          // Apply margins for both Text and Image
          applyMargins(componentElement, componentProps);

          // Handle width (Text and Image may have percentage widths)
          if (componentProps.width !== undefined) {
            const pixelWidth = convertPercentageWidth(componentProps.width, parentWidth);
            componentElement.style.width = `${pixelWidth}px`;
            currentWidth = pixelWidth;
          }

          // Image-specific: height
          if (displayName === 'Image' && componentProps.height !== undefined) {
            componentElement.style.height = `${componentProps.height}px`;
          }
        }

        // Process children recursively
        const childIds = componentNode.data.nodes || [];
        childIds.forEach((childId: string) => {
          processComponent(childId, currentWidth, componentElement);
        });

        return currentWidth;
      } catch (e) {
        console.warn('Error processing component:', e);
        return parentWidth;
      }
    };

    // Process all page children
    const pageChildIds = pageNode.data.nodes || [];
    pageChildIds.forEach((childId: string) => {
      processComponent(childId, contentWidth, clonedPageElement);
    });
  } catch (error) {
    console.warn('Error in applyCraftJsDimensions:', error);
  }
};

/**
 * Get all pages from Craft.js editor state
 */
const getPagesFromEditorState = (query: any): Array<{ id: string; node: any; element: HTMLElement | null }> => {
  try {
    // Get all nodes - query.getNodes() returns an object with node IDs as keys
    const allNodes = query.getNodes();
    
    // Find Document node by checking all nodes
    const rootNode = Object.values(allNodes).find((node: any) => 
      node?.data?.custom?.displayName === 'Document'
    ) as any;

    if (!rootNode) {
      console.warn('Document node not found in editor state');
      return [];
    }

    // Get all page IDs from the Document node
    const pageIds = rootNode.data?.nodes || [];
    
    // Get page nodes and their DOM elements
    const pages = pageIds.map((pageId: string) => {
      try {
        // Get page node from the allNodes object
        const pageNode = allNodes[pageId];
        if (!pageNode || pageNode.data?.custom?.displayName !== 'Page') {
          return null;
        }

        // Find the DOM element for this page
        const pageNumber = pageNode.data?.props?.pageNumber;
        const pageElement = document.querySelector(`[data-page="${pageNumber || pageId}"]`) as HTMLElement;
        
        return {
          id: pageId,
          node: pageNode,
          element: pageElement
        };
      } catch (error) {
        console.warn(`Error getting page ${pageId}:`, error);
        return null;
      }
    }).filter((page: any) => page !== null);

    // Sort by page number
    return pages.sort((a: any, b: any) => {
      const pageNumA = a.node.data.props?.pageNumber || 0;
      const pageNumB = b.node.data.props?.pageNumber || 0;
      return pageNumA - pageNumB;
    });
  } catch (error) {
    console.error('Error getting pages from editor state:', error);
    return [];
  }
};

/**
 * Generate PDF from all Page components
 */
export const generatePDF = async (
  options: PDFGenerationOptions = {}
): Promise<void> => {
  const {
    filename = 'document.pdf',
    quality = 1,
    scale = 2, // Higher scale for better quality
    query
  } = options;

  if (!query) {
    throw new Error('Craft.js query is required for PDF generation');
  }

  try {
    // Get all pages from Craft.js editor state
    const pages = getPagesFromEditorState(query);

    if (pages.length === 0) {
      throw new Error('No pages found to export');
    }

    // Initialize PDF - will be set properly when processing first page
    let pdf: jsPDF | null = null;

    // Hide all toolbars and page numbers globally before capturing
    // Find toolbars by their characteristics: absolute positioning, z-40 class, small height
    const allToolbars = document.querySelectorAll('div.absolute.z-40');
    const allPageNumbers = document.querySelectorAll('.absolute.bottom-2.right-2');
    
    const hiddenElements: Array<{ element: HTMLElement; originalDisplay: string | null; originalVisibility: string }> = [];
    
    // Hide all toolbars (they have absolute and z-40 classes, and are small)
    allToolbars.forEach((el) => {
      const htmlEl = el as HTMLElement;
      const rect = htmlEl.getBoundingClientRect();
      
      // Check if it's a toolbar: small height (<= 40px) - ComponentToolbar has height: 28px
      if (rect.height <= 40) {
        const originalDisplay = htmlEl.style.display;
        const originalVisibility = htmlEl.style.visibility;
        htmlEl.style.display = 'none';
        htmlEl.style.visibility = 'hidden';
        hiddenElements.push({ element: htmlEl, originalDisplay, originalVisibility });
      }
    });
    
    // Hide all page numbers
    allPageNumbers.forEach((el) => {
      const htmlEl = el as HTMLElement;
      const originalDisplay = htmlEl.style.display;
      const originalVisibility = htmlEl.style.visibility;
      htmlEl.style.display = 'none';
      htmlEl.style.visibility = 'hidden';
      hiddenElements.push({ element: htmlEl, originalDisplay, originalVisibility });
    });

    // Process each page
    for (let i = 0; i < pages.length; i++) {
      const { node: pageNode, element: pageElement } = pages[i];
      
      if (!pageElement) {
        console.warn(`Page ${i + 1} DOM element not found, skipping`);
        continue;
      }

      try {
        // Get page dimensions from Craft.js state (exact dimensions from editor)
        const pageProps = pageNode.data.props || {};
        const pageWidth = pageProps.pageWidth || 794;
        const pageHeight = pageProps.pageHeight || 1123;

        // Scroll page into view to ensure it's fully rendered
        pageElement.scrollIntoView({ behavior: 'instant', block: 'nearest' });
        
        // Wait longer to ensure DOM updates (hiding elements) take effect
        await new Promise(resolve => setTimeout(resolve, 200));

        // Capture the page as canvas
        const canvas = await html2canvas(pageElement, {
          scale: scale,
          useCORS: true,
          logging: false,
          backgroundColor: pageProps.backgroundColor || '#ffffff',
          width: pageWidth,
          height: pageHeight,
          windowWidth: pageWidth,
          windowHeight: pageHeight,
          scrollX: 0,
          scrollY: 0,
          onclone: (clonedDoc) => {
            // Apply exact dimensions from Craft.js state
            applyCraftJsDimensions(clonedDoc, pageElement, pageNode, query);
          }
        });

        // Convert canvas to image
        const imgData = canvas.toDataURL('image/png', quality);

        // Get dimensions for this page (may vary per page) - use exact dimensions from Craft.js
        const pageWidthMM = (pageWidth * 25.4) / 96;
        const pageHeightMM = (pageHeight * 25.4) / 96;

        // Create PDF document on first page or add new page for subsequent pages
        if (i === 0) {
          // Initialize PDF with first page dimensions
          pdf = new jsPDF({
            orientation: pageHeightMM > pageWidthMM ? 'portrait' : 'landscape',
            unit: 'mm',
            format: [pageWidthMM, pageHeightMM]
          });
        } else {
          // Add new page for subsequent pages
          if (!pdf) {
            throw new Error('PDF not initialized');
          }
          pdf.addPage([pageWidthMM, pageHeightMM], 
            pageHeightMM > pageWidthMM ? 'portrait' : 'landscape');
        }

        // Add image to PDF, fitting to page dimensions
        pdf.addImage(imgData, 'PNG', 0, 0, pageWidthMM, pageHeightMM, undefined, 'FAST');
      } catch (error) {
        // Restore all hidden elements even if error occurs
        hiddenElements.forEach(({ element, originalDisplay, originalVisibility }) => {
          element.style.display = originalDisplay || '';
          element.style.visibility = originalVisibility || '';
        });
        throw error;
      }
    }

    // Restore all hidden elements after PDF generation
    hiddenElements.forEach(({ element, originalDisplay, originalVisibility }) => {
      element.style.display = originalDisplay || '';
      element.style.visibility = originalVisibility || '';
    });

    // Save the PDF (pdf should always be initialized at this point)
    if (pdf) {
      pdf.save(filename);
    } else {
      throw new Error('PDF generation failed: PDF document was not created');
    }
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
};

