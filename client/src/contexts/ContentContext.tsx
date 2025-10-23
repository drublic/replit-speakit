import { createContext, useContext, useState, ReactNode } from "react";
import type { ContentData } from "@shared/schema";

interface ContentContextType {
  content: ContentData | null;
  setContent: (content: ContentData | null) => void;
  currentWordIndex: number;
  setCurrentWordIndex: (index: number) => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  playbackRate: number;
  setPlaybackRate: (rate: number) => void;
  selectedVoice: string;
  setSelectedVoice: (voice: string) => void;
}

const ContentContext = createContext<ContentContextType | undefined>(undefined);

export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<ContentData | null>(null);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [selectedVoice, setSelectedVoice] = useState("");

  return (
    <ContentContext.Provider
      value={{
        content,
        setContent,
        currentWordIndex,
        setCurrentWordIndex,
        isPlaying,
        setIsPlaying,
        playbackRate,
        setPlaybackRate,
        selectedVoice,
        setSelectedVoice,
      }}
    >
      {children}
    </ContentContext.Provider>
  );
}

export function useContent() {
  const context = useContext(ContentContext);
  if (context === undefined) {
    throw new Error("useContent must be used within a ContentProvider");
  }
  return context;
}
