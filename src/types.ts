export type DivergenceCategory = 
  | "Erreur d'OCR" 
  | "Modernisation" 
  | "Silence éditorial" 
  | "Variante stylistique";

export interface DiffSegment {
  operation: number; // -1 = DELETE, 0 = EQUAL, 1 = INSERT
  text: string;
  index: number;
}

export interface DivergencePayload {
  segment1: string;
  segment2: string;
  contextBefore: string;
  contextAfter: string;
  index: number;
}

export interface AnalysisResult {
  classification: DivergenceCategory;
  explanation: string;
  confidence: number;
  historicalContext?: string;
  offlineFallback?: boolean;
  error?: string;
}

export interface SavedAnnotation {
  id: string;
  segment1: string;
  segment2: string;
  contextBefore: string;
  contextAfter: string;
  classification: DivergenceCategory | "Non classé" | string;
  explanation: string;
  confidence: number;
  historicalContext?: string;
  offlineFallback?: boolean;
  userNotes: string;
  timestamp: number;
}
