import { useContent } from "@/contexts/ContentContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const SPEED_OPTIONS = [
  { value: 0.5, label: "0.5x" },
  { value: 0.75, label: "0.75x" },
  { value: 1, label: "1x" },
  { value: 1.25, label: "1.25x" },
  { value: 1.5, label: "1.5x" },
  { value: 2, label: "2x" },
];

export function SpeedSelector() {
  const { playbackRate, setPlaybackRate } = useContent();

  return (
    <Select 
      value={playbackRate.toString()} 
      onValueChange={(value) => setPlaybackRate(parseFloat(value))}
    >
      <SelectTrigger className="w-28" data-testid="select-speed">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {SPEED_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value.toString()}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
