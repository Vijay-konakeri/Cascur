import React from 'react';
import { 
  FileText, 
  FileImage, 
  FileType, 
  FileArchive, 
  FileCode,
  File,
  FileSpreadsheet,
  Presentation
} from 'lucide-react';
import { cn } from '../utils/cn';

interface FileIconProps {
  fileType: string;
  fileName: string;
  className?: string;
  size?: number;
}

export const FileIcon: React.FC<FileIconProps> = ({ 
  fileType, 
  fileName,
  className,
  size = 24
}) => {
  // Determine the appropriate icon based on file type or extension
  const getIcon = () => {
    const fileExtension = fileName.split('.').pop()?.toLowerCase();
    
    // Check MIME type first
    if (fileType.startsWith('image/')) {
      return <FileImage size={size} />;
    } else if (fileType === 'application/pdf') {
      return <FileType size={size} />;
    } else if (fileType.includes('spreadsheet') || fileType.includes('excel') || 
               ['xlsx', 'xls', 'csv'].includes(fileExtension || '')) {
      return <FileSpreadsheet size={size} />;
    } else if (fileType.includes('presentation') || fileType.includes('powerpoint') ||
               ['ppt', 'pptx'].includes(fileExtension || '')) {
      return <Presentation size={size} />;
    } else if (fileType.includes('word') || fileType === 'text/plain' ||
               ['doc', 'docx', 'txt', 'rtf'].includes(fileExtension || '')) {
      return <FileText size={size} />;
    } else if (['zip', 'rar', '7z', 'tar', 'gz'].includes(fileExtension || '')) {
      return <FileArchive size={size} />;
    } else if (['js', 'ts', 'jsx', 'tsx', 'html', 'css', 'py', 'java', 'c', 'cpp'].includes(fileExtension || '')) {
      return <FileCode size={size} />;
    }
    
    // Default file icon
    return <File size={size} />;
  };

  return (
    <div className={cn("text-gray-600 dark:text-gray-300", className)}>
      {getIcon()}
    </div>
  );
};
