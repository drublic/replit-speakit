import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Volume2, Zap, Sparkles, BookMarked, Upload, Link as LinkIcon } from "lucide-react";
import heroImage from "@assets/generated_images/Woman_reading_with_headphones_1988eaa7.png";
import { useAuth } from "@/contexts/AuthContext";
import { useContent } from "@/contexts/ContentContext";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function Landing() {
  const [, setLocation] = useLocation();
  const { signIn, isAuthenticated, user } = useAuth();
  const { setContent } = useContent();
  const { toast } = useToast();
  const [url, setUrl] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processContentMutation = useMutation({
    mutationFn: async (data: { type: 'url' | 'pdf'; url?: string; file?: File }) => {
      if (data.type === 'url') {
        return apiRequest("POST", "/api/content/process", { type: 'url', url: data.url });
      } else {
        const formData = new FormData();
        formData.append('file', data.file!);
        
        const response = await fetch('/api/content/upload-pdf', {
          method: 'POST',
          body: formData,
        });
        
        if (!response.ok) {
          throw new Error('Failed to upload PDF');
        }
        
        return response.json();
      }
    },
    onSuccess: (data) => {
      setContent(data);
      setLocation('/reader');
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to process content",
        variant: "destructive",
      });
    },
  });

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      toast({
        title: "URL Required",
        description: "Please enter a valid URL",
        variant: "destructive",
      });
      return;
    }
    processContentMutation.mutate({ type: 'url', url: url.trim() });
  };

  const handleFileUpload = (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "PDF files must be under 10MB",
        variant: "destructive",
      });
      return;
    }
    
    if (file.type !== 'application/pdf') {
      toast({
        title: "Invalid File Type",
        description: "Please upload a PDF file",
        variant: "destructive",
      });
      return;
    }

    processContentMutation.mutate({ type: 'pdf', file });
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileUpload(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Volume2 className="w-6 h-6 text-primary" />
            <span className="text-xl font-bold">Speakit</span>
          </div>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <Button variant="ghost" onClick={() => setLocation('/history')} data-testid="link-history">
                  History
                </Button>
                <span className="text-sm text-muted-foreground">{user?.email}</span>
              </div>
            ) : (
              <>
                <Button variant="ghost" onClick={signIn} data-testid="button-login">
                  Log In
                </Button>
                <Button onClick={signIn} data-testid="button-signup">
                  Sign Up
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-background to-background">
        <div className="max-w-6xl mx-auto px-6 py-16 md:py-24">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <h1 className="text-5xl md:text-6xl font-bold leading-tight">
                Listen to Any Article or PDF
              </h1>
              <p className="text-xl md:text-2xl text-muted-foreground">
                Transform your reading into an immersive audio experience with AI-powered text-to-speech
              </p>
              <div className="flex flex-wrap gap-3 pt-4">
                <Button size="lg" onClick={() => document.getElementById('url-input')?.focus()} data-testid="button-start-listening">
                  Start Listening
                </Button>
                <Button size="lg" variant="outline" onClick={() => fileInputRef.current?.click()} data-testid="button-upload-pdf">
                  Upload PDF
                </Button>
              </div>
            </div>
            <div className="relative">
              <img 
                src={heroImage} 
                alt="Person reading with headphones" 
                className="w-full rounded-md shadow-lg"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Input Section */}
      <section className="max-w-6xl mx-auto px-6 py-16 md:py-20">
        <div className="grid md:grid-cols-2 gap-8">
          {/* URL Input */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-primary">
              <LinkIcon className="w-5 h-5" />
              <h3 className="text-lg font-semibold">Paste a URL</h3>
            </div>
            <form onSubmit={handleUrlSubmit} className="space-y-3">
              <Input
                id="url-input"
                type="url"
                placeholder="https://example.com/article"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                disabled={processContentMutation.isPending}
                className="h-12"
                data-testid="input-url"
              />
              <Button 
                type="submit" 
                className="w-full h-12" 
                disabled={processContentMutation.isPending}
                data-testid="button-process-url"
              >
                {processContentMutation.isPending ? "Processing..." : "Listen Now"}
              </Button>
            </form>
            <p className="text-sm text-muted-foreground">
              We'll extract the main content and start reading immediately
            </p>
          </div>

          {/* PDF Upload */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-primary">
              <Upload className="w-5 h-5" />
              <h3 className="text-lg font-semibold">Upload a PDF</h3>
            </div>
            <div
              className={`border-2 border-dashed rounded-md p-8 text-center transition-colors ${
                isDragging ? 'border-primary bg-primary/5' : 'border-border'
              } ${processContentMutation.isPending ? 'opacity-50 pointer-events-none' : 'hover-elevate cursor-pointer'}`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              data-testid="dropzone-pdf"
            >
              <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="font-medium mb-1">Drop your PDF here</p>
              <p className="text-sm text-muted-foreground mb-3">or click to browse</p>
              <p className="text-xs text-muted-foreground">Maximum file size: 10MB</p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                onChange={handleFileSelect}
                className="hidden"
                data-testid="input-file"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-muted/30 py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-center mb-12">Why Choose Speakit?</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center">
                <Volume2 className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold">Natural Voices</h3>
              <p className="text-muted-foreground">
                Choose from multiple high-quality, natural-sounding voices with adjustable speed
              </p>
            </div>
            
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center">
                <Zap className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold">Instant Playback</h3>
              <p className="text-muted-foreground">
                Real-time word highlighting and auto-scrolling for an immersive reading experience
              </p>
            </div>
            
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold">AI Summaries</h3>
              <p className="text-muted-foreground">
                Get concise summaries of long articles with the power of AI
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="max-w-6xl mx-auto px-6 text-center text-sm text-muted-foreground">
          <p>&copy; 2024 Speakit. Transform your reading experience.</p>
        </div>
      </footer>
    </div>
  );
}
