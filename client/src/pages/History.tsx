import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useContent } from "@/contexts/ContentContext";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { authFetch } from "@/lib/authFetch";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Clock, BookMarked, Trash2, Play } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { ReadingHistory, Bookmark } from "@shared/schema";

export default function History() {
  const [, setLocation] = useLocation();
  const { user, isAuthenticated, loading } = useAuth();
  const { setContent } = useContent();
  const { toast } = useToast();

  // Redirect if not authenticated (after loading completes)
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      setLocation('/');
    }
  }, [loading, isAuthenticated, setLocation]);

  // Show loading while auth state is being determined
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const { data: history = [], isLoading: historyLoading } = useQuery<ReadingHistory[]>({
    queryKey: ['/api/reading-history'],
    queryFn: async () => {
      const response = await authFetch('/api/reading-history');
      if (!response.ok) throw new Error('Failed to fetch history');
      return response.json();
    },
    enabled: isAuthenticated,
  });

  const { data: bookmarks = [], isLoading: bookmarksLoading } = useQuery<Bookmark[]>({
    queryKey: ['/api/bookmarks'],
    queryFn: async () => {
      const response = await authFetch('/api/bookmarks');
      if (!response.ok) throw new Error('Failed to fetch bookmarks');
      return response.json();
    },
    enabled: isAuthenticated,
  });

  const deleteHistoryMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/reading-history/${id}`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reading-history'] });
      toast({ title: "Removed from history" });
    },
  });

  const deleteBookmarkMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/bookmarks/${id}`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/bookmarks'] });
      toast({ title: "Bookmark removed" });
    },
  });

  const resumeReadingMutation = useMutation({
    mutationFn: async (item: ReadingHistory | Bookmark) => {
      // Re-fetch content based on source
      if (item.sourceType === 'url' && item.sourceUrl) {
        return apiRequest("POST", "/api/content/process", { type: 'url', url: item.sourceUrl });
      }
      throw new Error("Cannot resume PDF content");
    },
    onSuccess: (data, item) => {
      setContent(data);
      setLocation('/reader');
    },
    onError: () => {
      toast({
        title: "Unable to Resume",
        description: "Could not reload this content",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => setLocation('/')}
            data-testid="button-back"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold">Your Library</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <Tabs defaultValue="history" className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="history" data-testid="tab-history">
              <Clock className="w-4 h-4 mr-2" />
              Reading History
            </TabsTrigger>
            <TabsTrigger value="bookmarks" data-testid="tab-bookmarks">
              <BookMarked className="w-4 h-4 mr-2" />
              Bookmarks
            </TabsTrigger>
          </TabsList>

          <TabsContent value="history" className="space-y-4">
            {historyLoading ? (
              <div className="text-center py-12 text-muted-foreground">Loading...</div>
            ) : history.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No reading history yet</p>
                <p className="text-sm mt-2">Start listening to articles to build your history</p>
              </div>
            ) : (
              history.map((item) => (
                <Card key={item.id} className="p-4" data-testid={`history-item-${item.id}`}>
                  <div className="flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold mb-1 truncate">{item.title}</h3>
                      <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                        {item.contentPreview}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>{item.wordCount} words</span>
                        <span>{item.progress}% complete</span>
                        <span>{new Date(item.updatedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.sourceType === 'url' && item.sourceUrl && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => resumeReadingMutation.mutate(item)}
                          disabled={resumeReadingMutation.isPending}
                          data-testid={`button-resume-${item.id}`}
                        >
                          <Play className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteHistoryMutation.mutate(item.id)}
                        disabled={deleteHistoryMutation.isPending}
                        data-testid={`button-delete-history-${item.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="bookmarks" className="space-y-4">
            {bookmarksLoading ? (
              <div className="text-center py-12 text-muted-foreground">Loading...</div>
            ) : bookmarks.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <BookMarked className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No bookmarks yet</p>
                <p className="text-sm mt-2">Bookmark articles to save them for later</p>
              </div>
            ) : (
              bookmarks.map((item) => (
                <Card key={item.id} className="p-4" data-testid={`bookmark-item-${item.id}`}>
                  <div className="flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold mb-1 truncate">{item.title}</h3>
                      <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                        {item.contentPreview}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>{item.wordCount} words</span>
                        <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.sourceType === 'url' && item.sourceUrl && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => resumeReadingMutation.mutate(item)}
                          disabled={resumeReadingMutation.isPending}
                          data-testid={`button-resume-bookmark-${item.id}`}
                        >
                          <Play className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteBookmarkMutation.mutate(item.id)}
                        disabled={deleteBookmarkMutation.isPending}
                        data-testid={`button-delete-bookmark-${item.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
