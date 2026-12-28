"use client";

import { useState } from "react";
import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";

const PICTURE = /\.(png|jpe?g|gif|webp|bmp|svg|avif)$/i;

// Small preview of a file: a picture is shown, anything else gets an icon with its type.
// Give either the picked file, or the address and name of a saved one.
export function FilePreview({ file, src, name = file?.name ?? "", className }: { file?: File; src?: string; name?: string; className?: string }) {
  const box = cn("h-32 w-48 shrink-0 rounded-lg border border-border bg-surface-muted", className);
  if (file ? file.type.startsWith("image/") : PICTURE.test(name)) {
    // the temporary address of a picked file is released when the picture goes away
    const attach = file
      ? (img: HTMLImageElement) => {
          const url = URL.createObjectURL(file);
          img.src = url;
          return () => URL.revokeObjectURL(url);
        }
      : undefined;
    // eslint-disable-next-line @next/next/no-img-element
    return <img key={file ? `${file.name}-${file.size}-${file.lastModified}` : src} ref={attach} src={src} alt={name} className={cn(box, "object-contain")} />;
  }
  return (
    <span className={cn(box, "flex flex-col items-center justify-center gap-1 text-muted")}>
      <FileText size={20} />
      <span className="max-w-full truncate px-1 text-[10px] uppercase">{name.split(".").pop()}</span>
    </span>
  );
}

// A normal file input with the preview of what was picked
export function PreviewFileInput(props: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange">) {
  const [file, setFile] = useState<File>();
  // the preview also goes away when the form is reset after saving
  const attach = (input: HTMLInputElement) => {
    const form = input.form;
    const clear = () => setFile(undefined);
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  };
  return (
    <span className="flex flex-col items-start gap-2">
      <input {...props} ref={attach} type="file" onChange={(e) => setFile(e.target.files?.[0])} />
      {file && <FilePreview file={file} />}
    </span>
  );
}
