import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useContent } from "@/contexts/ContentContext";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Play, Pause, Square, Sparkles, BookMarked, ArrowLeft } from "lucide-react";
import { VoiceSelector } from "@/components/VoiceSelector";
import { SpeedSelector } from "@/components/SpeedSelector";
import { SummaryModal } from "@/components/SummaryModal";
import { useSpeech } from "@/hooks/useSpeech";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { authFetch } from "@/lib/authFetch";
import { useToast } from "@/hooks/use-toast";

export default function Reader() {
  const [, setLocation] = useLocation();
  const { content, currentWordIndex, setCurrentWordIndex, isPlaying, setIsPlaying } = useContent();
  const { isAuthenticated, user } = useAuth();
  const { toast } = useToast();
  const { startSpeech, pauseSpeech, stopSpeech, resumeSpeech } = useSpeech();
  const [showSummary, setShowSummary] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const textContainerRef = useRef<HTMLDivElement>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);

  // Redirect if no content
  useEffect(() => {
    if (!content) {
      setLocation('/');
    }
  }, [content, setLocation]);

  // Auto-scroll to current word
  useEffect(() => {
    if (currentWordIndex >= 0 && wordRefs.current[currentWordIndex]) {
      const wordElement = wordRefs.current[currentWordIndex];
      const container = textContainerRef.current;
      
      if (wordElement && container) {
        const wordRect = wordElement.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        
        // Check if word is out of view
        if (wordRect.top < containerRect.top + 100 || wordRect.bottom > containerRect.bottom - 100) {
          wordElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    }
  }, [currentWordIndex]);

  // Check if bookmarked
  const { data: bookmarks } = useQuery({
    queryKey: ['/api/bookmarks'],
    queryFn: async () => {
      const response = await authFetch('/api/bookmarks');
      if (!response.ok) throw new Error('Failed to fetch bookmarks');
      return response.json();
    },
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (bookmarks && content) {
      const bookmark = bookmarks.find((b: any) => 
        b.sourceUrl === content.sourceUrl || b.title === content.title
      );
      setIsBookmarked(!!bookmark);
    }
  }, [bookmarks, content]);

  // Save reading progress
  const saveProgressMutation = useMutation({
    mutationFn: async () => {
      if (!content) return;
      
      // Don't include userId - server will use it from verified token
      return apiRequest("POST", "/api/reading-history", {
        title: content.title,
        sourceType: content.sourceType,
        sourceUrl: content.sourceUrl,
        contentPreview: content.text.slice(0, 500),
        wordCount: content.wordCount,
        lastPosition: currentWordIndex,
        progress: Math.round((currentWordIndex / content.words.length) * 100),
      });
    },
  });

  // Auto-save progress periodically
  useEffect(() => {
    if (!isAuthenticated || !content) return;

    const interval = setInterval(() => {
      if (currentWordIndex > 0) {
        saveProgressMutation.mutate();
      }
    }, 10000); // Save every 10 seconds

    return () => clearInterval(interval);
  }, [isAuthenticated, currentWordIndex, content]);

  // Bookmark mutation
  const bookmarkMutation = useMutation({
    mutationFn: async () => {
      if (!content) return;
      
      if (isBookmarked) {
        // Remove bookmark
        const bookmark = bookmarks?.find((b: any) => 
          b.sourceUrl === content.sourceUrl || b.title === content.title
        );
        if (bookmark) {
          return apiRequest("DELETE", `/api/bookmarks/${bookmark.id}`, undefined);
        }
      } else {
        // Add bookmark - don't include userId, server will use it from verified token
        return apiRequest("POST", "/api/bookmarks", {
          title: content.title,
          sourceType: content.sourceType,
          sourceUrl: content.sourceUrl,
          contentPreview: content.text.slice(0, 500),
          wordCount: content.wordCount,
        });
      }
    },
    onSuccess: () => {
      setIsBookmarked(!isBookmarked);
      queryClient.invalidateQueries({ queryKey: ['/api/bookmarks'] });
      toast({
        title: isBookmarked ? "Bookmark Removed" : "Bookmarked",
        description: isBookmarked ? "Removed from your bookmarks" : "Added to your bookmarks",
      });
    },
  });

  const handlePlayPause = () => {
    if (!content) return;
    
    if (isPlaying) {
      pauseSpeech();
    } else {
      if (currentWordIndex === 0) {
        startSpeech();
      } else {
        resumeSpeech();
      }
    }
  };

  const handleStop = () => {
    stopSpeech();
    setCurrentWordIndex(0);
  };

  const handleBookmark = () => {
    if (!isAuthenticated) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to bookmark articles",
        variant: "destructive",
      });
      return;
    }
    bookmarkMutation.mutate();
  };

  if (!content) return null;

  const progress = content.words.length > 0 
    ? (currentWordIndex / content.words.length) * 100 
    : 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-50">
        <Progress value={progress} className="h-1 rounded-none" />
      </div>

      {/* Header */}
      <header className="sticky top-1 z-40 bg-background/95 backdrop-blur border-b">
        <div className="max-w-3xl mx-auto px-6 py-3 flex items-center justify-between gap-4">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => setLocation('/')}
            data-testid="button-back"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          
          <h1 className="text-sm md:text-base font-medium truncate flex-1">
            {content.title}
          </h1>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleBookmark}
              disabled={bookmarkMutation.isPending}
              data-testid="button-bookmark"
              className={isBookmarked ? "text-primary" : ""}
            >
              <BookMarked className="w-5 h-5" fill={isBookmarked ? "currentColor" : "none"} />
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowSummary(true)}
              data-testid="button-summarize"
            >
              <Sparkles className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Text Content */}
      <main 
        ref={textContainerRef}
        className="flex-1 overflow-y-auto px-6 py-12"
      >
        <div className="max-w-3xl mx-auto">
          <article className="font-serif text-lg md:text-xl leading-relaxed space-y-1">
            {content.words.map((word, index) => (
              <span
                key={index}
                ref={(el) => (wordRefs.current[index] = el)}
                className={`transition-all duration-150 ${
                  index === currentWordIndex
                    ? 'bg-yellow-200 dark:bg-yellow-900/50 font-semibold px-1 rounded'
                    : ''
                }`}
                data-testid={`word-${index}`}
              >
                {word}{' '}
              </span>
            ))}
          </article>
        </div>
      </main>

      {/* Control Bar */}
      <div className="sticky bottom-0 z-40 bg-background/95 backdrop-blur-md border-t">
        <div className="max-w-3xl mx-auto px-6 py-4">
          <div className="flex flex-col md:flex-row items-center gap-4">
            {/* Voice & Speed Controls */}
            <div className="flex items-center gap-3 w-full md:w-auto">
              <VoiceSelector />
              <SpeedSelector />
            </div>

            {/* Playback Controls */}
            <div className="flex items-center gap-2 justify-center flex-1">
              <Button
                size="icon"
                onClick={handlePlayPause}
                data-testid="button-play-pause"
                className="h-12 w-12"
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </Button>
              
              <Button
                size="icon"
                variant="ghost"
                onClick={handleStop}
                data-testid="button-stop"
              >
                <Square className="w-5 h-5" />
              </Button>
            </div>

            {/* Progress Info */}
            <div className="text-sm text-muted-foreground w-full md:w-auto text-center md:text-right">
              {currentWordIndex} / {content.words.length} words
            </div>
          </div>
        </div>
      </div>

      {/* Summary Modal */}
      <SummaryModal 
        open={showSummary} 
        onOpenChange={setShowSummary}
        text={content.text}
      />
    </div>
  );
}
