import { useEffect, useState } from "react";
import { useContent } from "@/contexts/ContentContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function VoiceSelector() {
  const { selectedVoice, setSelectedVoice } = useContent();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      const englishVoices = availableVoices.filter(v => v.lang.startsWith('en'));
      setVoices(englishVoices);
      
      // Set default voice (prefer Google voices for quality)
      if (!selectedVoice && englishVoices.length > 0) {
        const googleVoice = englishVoices.find(v => v.name.includes('Google'));
        const defaultVoice = googleVoice || englishVoices[0];
        setSelectedVoice(defaultVoice.name);
      }
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, [selectedVoice, setSelectedVoice]);

  // Find at least one male and one female voice for display
  const maleVoice = voices.find(v => 
    v.name.toLowerCase().includes('male') || 
    v.name.toLowerCase().includes('david') ||
    v.name.toLowerCase().includes('james')
  );
  const femaleVoice = voices.find(v => 
    v.name.toLowerCase().includes('female') || 
    v.name.toLowerCase().includes('samantha') ||
    v.name.toLowerCase().includes('karen')
  );

  // Use the first two distinct voices if we don't find male/female
  const displayVoices = [maleVoice, femaleVoice].filter(Boolean).length >= 2
    ? [maleVoice, femaleVoice].filter(Boolean)
    : voices.slice(0, 2);

  // Add all other voices
  const allDisplayVoices = [...new Set([...displayVoices, ...voices])];

  return (
    <Select value={selectedVoice} onValueChange={setSelectedVoice}>
      <SelectTrigger className="w-40" data-testid="select-voice">
        <SelectValue placeholder="Voice" />
      </SelectTrigger>
      <SelectContent>
        {allDisplayVoices.map((voice) => (
          <SelectItem key={voice.name} value={voice.name}>
            {voice.name.split(' ')[0]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
