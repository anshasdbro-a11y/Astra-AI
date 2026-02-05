
export type Role = 'user' | 'assistant' | 'system';

export interface MessagePart {
  text?: string;
  image?: string;
  searchResult?: {
    uri: string;
    title: string;
  }[];
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  parts?: MessagePart[];
  timestamp: number;
}

export interface ChatThread {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
}

export type ModelType = 'gemini-3-flash-preview' | 'gemini-3-pro-preview';
