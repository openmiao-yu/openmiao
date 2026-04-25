export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface Conversation {
  id: number;
  session_id: string;
  title: string;
  created_at: string;
  updated_at: string | null;
  messages?: Message[];
}

export interface Document {
  id: number;
  title: string;
  content: string;
  category: string;
  created_at: string;
  updated_at: string | null;
}

export interface ChatRequest {
  message: string;
  session_id?: string;
}

export interface ChatResponse {
  content: string;
  session_id: string;
  messages: Message[];
}
