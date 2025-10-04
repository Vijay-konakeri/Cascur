import { FileAttachment } from '../types';

/**
 * Process files for RAG-based chat
 */
export const fileProcessor = {
  /**
   * Upload a file to Puter filesystem
   */
  uploadToPuter: async (file: File, onProgressUpdate?: (progress: number) => void): Promise<string> => {
    // Fix the type check for filesystem API
    if (typeof window.puter === 'undefined' || typeof window.puter.fs === 'undefined') {
      throw new Error("Puter filesystem API not available");
    }
    
    try {
      // Generate a unique path for the file
      const fileName = `cascur_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      
      // Upload with progress tracking
      const uploadedFile = await window.puter.fs.write(
        fileName,
        file,
        {
          onProgress: (progress: number) => {
            if (onProgressUpdate) {
              onProgressUpdate(Math.round(progress * 100));
            }
          }
        }
      );
      
      return uploadedFile.path;
    } catch (error) {
      console.error("Error uploading to Puter:", error);
      throw error;
    }
  },
  
  /**
   * Process a file into an attachment object
   */
  processFile: async (file: File, onProgressUpdate?: (progress: number) => void): Promise<FileAttachment> => {
    try {
      // Create file attachment object
      const attachment: FileAttachment = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        name: file.name,
        size: file.size,
        type: file.type || guessFileTypeFromName(file.name),
        uploadProgress: 0
      };
      
      // Upload to Puter and track progress
      const updateProgress = (progress: number) => {
        attachment.uploadProgress = progress;
        if (onProgressUpdate) {
          onProgressUpdate(progress);
        }
      };
      
      // Start with 0% progress
      updateProgress(0);
      
      // Upload to Puter
      const puterPath = await fileProcessor.uploadToPuter(file, updateProgress);
      
      // Update with complete info
      attachment.puterPath = puterPath;
      attachment.uploadProgress = 100;
      
      return attachment;
    } catch (error) {
      console.error("Error processing file:", error);
      throw error;
    }
  }
};

/**
 * Guess file type from filename if MIME type is not available
 */
function guessFileTypeFromName(filename: string): string {
  const extension = filename.split('.').pop()?.toLowerCase() || '';
  
  const mimeTypes: Record<string, string> = {
    // Documents
    'pdf': 'application/pdf',
    'doc': 'application/msword',
    'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'txt': 'text/plain',
    'rtf': 'application/rtf',
    
    // Spreadsheets
    'xls': 'application/vnd.ms-excel',
    'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'csv': 'text/csv',
    
    // Presentations
    'ppt': 'application/vnd.ms-powerpoint',
    'pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    
    // Archives
    'zip': 'application/zip',
    'rar': 'application/x-rar-compressed',
    '7z': 'application/x-7z-compressed',
    
    // Code
    'js': 'application/javascript',
    'ts': 'application/typescript',
    'jsx': 'text/jsx',
    'tsx': 'text/tsx',
    'html': 'text/html',
    'css': 'text/css',
    'json': 'application/json',
    
    // Images
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'png': 'image/png',
    'gif': 'image/gif',
    'svg': 'image/svg+xml',
    
    // Others
    'md': 'text/markdown'
  };
  
  return mimeTypes[extension] || 'application/octet-stream';
}
