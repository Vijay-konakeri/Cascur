export interface MessageVersion {
  content: string;
  timestamp: Date;
  response?: string;
}

export interface FileAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  url?: string;
  puterPath?: string; // Path in Puter filesystem
  uploadProgress?: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
  imageUrl?: string;
  attachments?: FileAttachment[];
  versionHistory?: MessageVersion[];
  parentMessageId?: string;
}

export interface ChatSettings {
  model: string;
  streaming: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

declare global {
  interface Window {
    puter: {
      ai: {
        chat: (
          prompt: string | { role: string, content: any[] }[],
          options: { model: string; stream: boolean }
        ) => Promise<any>;
        txt2img: (prompt: string, options: { model: string; quality: string }) => Promise<HTMLImageElement>;
        txt2speech: (text: string, options: { language: string; voice: string; engine: string }) => Promise<{ play: () => void }>;
      };
      auth: {
        signIn: () => Promise<void>;
        signOut: () => Promise<void>;
        isSignedIn: () => Promise<boolean>;
        getUser: () => Promise<{ username: string; email?: string }>;
      };
      kv: {
        set: (key: string, value: string) => Promise<void>;
        get: (key: string) => Promise<string | null>;
        del: (key: string) => Promise<void>;
        list: () => Promise<string[]>;
        flush: () => Promise<void>;
        incr: (key: string) => Promise<number>;
        decr: (key: string) => Promise<number>;
      };
      fs: {
        write: (path: string, data: any, options?: { onProgress?: (progress: number) => void }) => Promise<{
          path: string;
          [key: string]: any;
        }>;
        read: (path: string) => Promise<any>;
        delete: (path: string) => Promise<void>;
        list: (path: string) => Promise<any[]>;
        exists: (path: string) => Promise<boolean>;
        mkdir: (path: string) => Promise<void>;
      };
    };
  }
}
