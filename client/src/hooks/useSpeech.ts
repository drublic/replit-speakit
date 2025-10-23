import { useEffect, useRef, useCallback } from "react";
import { useContent } from "@/contexts/ContentContext";

export function useSpeech() {
  const { 
    content, 
    currentWordIndex, 
    setCurrentWordIndex, 
    isPlaying, 
    setIsPlaying,
    playbackRate,
    selectedVoice 
  } = useContent();
  
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const currentUtteranceIndex = useRef(0);

  // Split text into chunks to avoid browser limits
  const chunkSize = 200; // words per chunk

  const getChunks = useCallback(() => {
    if (!content) return [];
    const chunks: string[] = [];
    for (let i = 0; i < content.words.length; i += chunkSize) {
      chunks.push(content.words.slice(i, i + chunkSize).join(' '));
    }
    return chunks;
  }, [content]);

  const speak = useCallback((chunkIndex: number) => {
    if (!content) return;
    
    const chunks = getChunks();
    if (chunkIndex >= chunks.length) {
      setIsPlaying(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(chunks[chunkIndex]);
    utterance.rate = playbackRate;
    
    // Set voice
    if (selectedVoice) {
      const voices = window.speechSynthesis.getVoices();
      const voice = voices.find(v => v.name === selectedVoice);
      if (voice) utterance.voice = voice;
    }

    let wordIndex = chunkIndex * chunkSize;
    
    utterance.onboundary = (event) => {
      if (event.name === 'word') {
        setCurrentWordIndex(wordIndex);
        wordIndex++;
      }
    };

    utterance.onend = () => {
      currentUtteranceIndex.current = chunkIndex + 1;
      if (currentUtteranceIndex.current < chunks.length && isPlaying) {
        speak(currentUtteranceIndex.current);
      } else {
        setIsPlaying(false);
      }
    };

    utterance.onerror = (event) => {
      console.error('Speech error:', event);
      setIsPlaying(false);
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [content, playbackRate, selectedVoice, setCurrentWordIndex, setIsPlaying, getChunks, isPlaying]);

  const startSpeech = useCallback(() => {
    if (!content) return;
    
    window.speechSynthesis.cancel();
    setCurrentWordIndex(0);
    currentUtteranceIndex.current = 0;
    setIsPlaying(true);
    speak(0);
  }, [content, setCurrentWordIndex, setIsPlaying, speak]);

  const pauseSpeech = useCallback(() => {
    window.speechSynthesis.pause();
    setIsPlaying(false);
  }, [setIsPlaying]);

  const resumeSpeech = useCallback(() => {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setIsPlaying(true);
    } else {
      // If not paused, restart from current position
      const chunkIndex = Math.floor(currentWordIndex / chunkSize);
      currentUtteranceIndex.current = chunkIndex;
      setIsPlaying(true);
      speak(chunkIndex);
    }
  }, [setIsPlaying, currentWordIndex, speak]);

  const stopSpeech = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setCurrentWordIndex(0);
    currentUtteranceIndex.current = 0;
  }, [setIsPlaying, setCurrentWordIndex]);

  // Update playback rate when it changes
  useEffect(() => {
    if (isPlaying && utteranceRef.current) {
      // Restart current chunk with new rate
      window.speechSynthesis.cancel();
      const chunkIndex = Math.floor(currentWordIndex / chunkSize);
      speak(chunkIndex);
    }
  }, [playbackRate]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  return {
    startSpeech,
    pauseSpeech,
    resumeSpeech,
    stopSpeech,
  };
}
