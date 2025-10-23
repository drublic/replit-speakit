import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface SummaryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  text: string;
}

export function SummaryModal({ open, onOpenChange, text }: SummaryModalProps) {
  const [summary, setSummary] = useState<string>("");

  const summarizeMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/content/summarize", { text });
      return response.summary;
    },
    onSuccess: (data) => {
      setSummary(data);
    },
  });

  const handleGenerate = () => {
    setSummary("");
    summarizeMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" data-testid="dialog-summary">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            AI Summary
          </DialogTitle>
          <DialogDescription>
            Get a concise summary of this content powered by AI
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!summary && !summarizeMutation.isPending && (
            <div className="text-center py-8">
              <Button 
                onClick={handleGenerate}
                data-testid="button-generate-summary"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Summary
              </Button>
            </div>
          )}

          {summarizeMutation.isPending && (
            <div className="text-center py-12">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
              <p className="text-muted-foreground">Generating summary...</p>
            </div>
          )}

          {summary && (
            <div className="space-y-3">
              <div className="bg-muted/50 p-6 rounded-md">
                <p className="text-base leading-relaxed">{summary}</p>
              </div>
              <Button 
                variant="outline" 
                onClick={handleGenerate}
                disabled={summarizeMutation.isPending}
                data-testid="button-regenerate-summary"
              >
                Regenerate
              </Button>
            </div>
          )}

          {summarizeMutation.isError && (
            <div className="text-center py-8 text-destructive">
              <p>Failed to generate summary. Please try again.</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
