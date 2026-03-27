import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ALL_MODELS, MODEL_GROUP_LABELS, getModelInfo } from "@/lib/models";
import { AlertTriangle } from "lucide-react";

interface ModelSelectorProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  className?: string;
}

const GROUP_ORDER = ["legacy", "calidad", "rapido", "flash", "economico", "experimental"];

export default function ModelSelector({ value, onChange, label = "Modelo de IA", className }: ModelSelectorProps) {
  const selected = getModelInfo(value);

  const grouped = GROUP_ORDER.map((group) => ({
    group,
    label: MODEL_GROUP_LABELS[group],
    models: ALL_MODELS.filter((m) => m.group === group),
  })).filter((g) => g.models.length > 0);

  return (
    <div className={className}>
      <Label className="text-sm font-medium mb-2 block">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger>
          <SelectValue>
            {selected && (
              <span className="flex items-center gap-2">
                <span>{selected.name}</span>
                <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${selected.badgeStyle}`}>
                  {selected.badge}
                </span>
              </span>
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {grouped.map(({ group, label: groupLabel, models }) => (
            <SelectGroup key={group}>
              <SelectLabel className="text-xs uppercase tracking-wider text-neutral-400 px-2 py-1">
                {groupLabel}
              </SelectLabel>
              {models.map((model) => (
                <SelectItem key={model.id} value={model.id}>
                  <span className="flex items-center gap-2">
                    <span>{model.name}</span>
                    <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${model.badgeStyle}`}>
                      {model.badge}
                    </span>
                  </span>
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
      {selected && (
        <p className="text-xs text-neutral-500 mt-1">{selected.description}</p>
      )}
      {selected?.textToImageOnly && (
        <div className="flex items-start gap-1.5 mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>Este modelo genera desde texto solamente. La foto capturada <strong>no será usada</strong> — el resultado depende únicamente del prompt.</span>
        </div>
      )}
    </div>
  );
}
