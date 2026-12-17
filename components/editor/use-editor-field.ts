import { useState } from "react";
import {
  optionalRichText,
  type RichTextDocument,
} from "../../lib/projects/rich-text";

export function useEditorField({
  required = false,
  onBusyChange,
}: { required?: boolean; onBusyChange?: (busy: boolean) => void } = {}) {
  const [value, setValue] = useState<string | null>(null);
  const [selection, setSelection] = useState<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  return {
    value,
    selection,
    uploading,
    ready: value !== null && !selection && !uploading,
    editorProps: {
      uploading,
      onImageSelectionChange: setSelection,
      onBusyChange(busy: boolean) {
        setUploading(busy);
        onBusyChange?.(busy);
      },
      onChange(json: string, document: RichTextDocument | null) {
        setValue(
          document && (!required || optionalRichText(document)) ? json : null,
        );
      },
    },
  };
}
