import React, { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useAutoResizeTextarea } from "@/hooks/use-auto-resize-textarea";
import { Sparkles, BadgeCheck, SendHorizontal, Mic, Paperclip, Loader2, PhoneOff } from "lucide-react";
import { Button } from "@/components/ui/button";

const TRANSFORM_OPTIONS = [
  {
    label: "Summarize",
    icon: Sparkles,
    color: "text-yellow-500",
    bg: "bg-yellow-100",
  },
  {
    label: "Correct Grammar",
    icon: BadgeCheck,
    color: "text-green-600",
    bg: "bg-green-100",
  },
  {
    label: "Compress",
    icon: SendHorizontal,
    color: "text-indigo-500",
    bg: "bg-indigo-100",
  },
];

export default function RuixenPromptBox({
  value,
  onChange,
  onSend,
  isLoading,
  disabled,
  placeholder = "Refine your message...",
  // Voice props
  onVoiceToggle,
  isVoiceConnected,
  isVoiceConnecting,
  // File upload props
  onFileUpload,
  uploadedFile,
  onClearFile,
  fileInputRef,
}) {
  const [selectedOption, setSelectedOption] = useState(null);

  const { textareaRef, adjustHeight } = useAutoResizeTextarea({
    minHeight: 60,
    maxHeight: 200,
  });

  const currentOption = TRANSFORM_OPTIONS.find((o) => o.label === selectedOption);

  const handleSend = () => {
    if (onSend) {
      onSend(selectedOption);
    }
    setSelectedOption(null);
    adjustHeight(true);
  };

  const canSend = value?.trim() || selectedOption;

  return (
    <div className="w-full px-4 py-4">
      <div className="max-w-2xl mx-auto space-y-3">
        {/* Uploaded file indicator */}
        {uploadedFile && (
          <div className="flex items-center gap-2 px-2">
            <Paperclip className="w-4 h-4 text-teal-500" />
            <span className="text-teal-600 text-xs truncate">{uploadedFile.name}</span>
            <button
              onClick={onClearFile}
              className="text-gray-400 hover:text-gray-600 text-xs"
            >
              ✕
            </button>
          </div>
        )}

        {/* Main Input Box */}
        <div className="relative rounded-xl bg-gray-900/50 dark:bg-white/5 border border-gray-700/50 p-4 shadow-sm backdrop-blur-sm">
          {currentOption && (
            <div
              className={cn(
                "absolute -top-3 left-4 px-2 py-0.5 text-xs font-medium rounded-md",
                currentOption.bg,
                currentOption.color,
                "shadow-sm"
              )}
            >
              <currentOption.icon className="inline-block w-3.5 h-3.5 mr-1" />
              {currentOption.label}
            </div>
          )}

          <Textarea
            ref={textareaRef}
            placeholder={placeholder}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              adjustHeight();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (canSend && !isLoading && !disabled) {
                  handleSend();
                }
              }
            }}
            disabled={disabled || isLoading}
            className={cn(
              "w-full resize-none bg-transparent border-none text-gray-100 text-sm sm:text-base",
              "focus:outline-none focus-visible:ring-0 placeholder:text-gray-500",
              "min-h-[60px] max-h-[200px]"
            )}
          />

          {/* Action Buttons Row */}
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-700/30">
            {/* Left side buttons */}
            <div className="flex items-center gap-2">
              {/* Voice Button */}
              <Button
                type="button"
                onClick={onVoiceToggle}
                disabled={isVoiceConnecting}
                size="icon"
                variant="ghost"
                className={cn(
                  "rounded-full h-9 w-9",
                  isVoiceConnected
                    ? "bg-red-500/20 hover:bg-red-500/30 text-red-400 animate-pulse"
                    : "hover:bg-gray-700/50 text-gray-400 hover:text-teal-400"
                )}
                data-testid="voice-button"
              >
                {isVoiceConnecting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isVoiceConnected ? (
                  <PhoneOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </Button>

              {/* File Upload Button */}
              <Button
                type="button"
                onClick={() => fileInputRef?.current?.click()}
                size="icon"
                variant="ghost"
                className="rounded-full h-9 w-9 hover:bg-gray-700/50 text-gray-400 hover:text-teal-400"
                data-testid="upload-button"
              >
                <Paperclip className="w-4 h-4" />
              </Button>
            </div>

            {/* Send Button */}
            <button
              onClick={handleSend}
              className={cn(
                "p-2.5 rounded-full transition-all duration-200",
                canSend && !isLoading && !disabled
                  ? "bg-gradient-to-r from-teal-500 to-emerald-400 text-white hover:from-teal-600 hover:to-emerald-500 shadow-lg shadow-teal-500/25"
                  : "bg-gray-700/50 text-gray-500 cursor-not-allowed"
              )}
              disabled={(!canSend || isLoading || disabled)}
              type="button"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <SendHorizontal className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Transform Options */}
        <div className="flex flex-wrap gap-2 justify-start">
          {TRANSFORM_OPTIONS.map(({ label, icon: Icon, color }) => {
            const isSelected = label === selectedOption;
            return (
              <button
                key={label}
                type="button"
                onClick={() =>
                  setSelectedOption(isSelected ? null : label)
                }
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 text-xs rounded-full border transition-all",
                  isSelected
                    ? "bg-teal-500/20 border-teal-500 text-teal-400"
                    : "bg-transparent border-gray-700/50 text-gray-400 hover:bg-gray-800/50 hover:border-gray-600"
                )}
              >
                <Icon className={cn("w-4 h-4", color)} />
                <span className="whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
