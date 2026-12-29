'use client';

import { ArrowLeft, ArrowRight, Trash2 } from 'lucide-react';
import { UploadDropzone } from './UploadDropzone';
import type { ProjectFragment } from '@/lib/types';

interface ProjectFragmentsEditorProps {
  readonly projectTitle: string;
  readonly fragments: readonly ProjectFragment[];
  readonly onChange: (next: readonly ProjectFragment[]) => void;
}

export function ProjectFragmentsEditor({
  projectTitle,
  fragments,
  onChange,
}: ProjectFragmentsEditorProps) {
  const moveFragment = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= fragments.length) return;
    const copy = [...fragments];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    onChange(copy);
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-border bg-obsidian/60 p-4">
      <span className="block font-mono text-xs text-pure">
        Fragmented Work Gallery (NZN /work Collage Pieces)
      </span>
      <UploadDropzone
        label="Add Fragment Image (.webp/.png/.jpg)"
        hint="Upload 2 to 4 visuals for the deconstructed collage cluster."
        kind="image"
        folder="fragments"
        accept=".png,.jpg,.jpeg,.webp"
        onUploaded={(url) =>
          onChange([
            ...fragments,
            {
              url,
              alt: `${projectTitle || 'Project'} visual fragment`,
              aspect: 'landscape',
            },
          ])
        }
      />
      {fragments.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {fragments.map((frag, idx) => (
            <div
              key={`${frag.url}-${idx}`}
              className="relative overflow-hidden rounded-lg border border-slate-border bg-obsidian"
            >
              <img
                src={frag.url}
                alt={frag.alt}
                width={240}
                height={150}
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="flex items-center justify-between border-t border-slate-border bg-obsidian-base px-1.5 py-1">
                <div className="flex gap-1">
                  <button
                    type="button"
                    aria-label={`Move fragment ${idx + 1} left`}
                    disabled={idx === 0}
                    onClick={() => moveFragment(idx, -1)}
                    className="flex h-7 w-7 items-center justify-center rounded text-slate-muted hover:text-gold disabled:opacity-35"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move fragment ${idx + 1} right`}
                    disabled={idx === fragments.length - 1}
                    onClick={() => moveFragment(idx, 1)}
                    className="flex h-7 w-7 items-center justify-center rounded text-slate-muted hover:text-gold disabled:opacity-35"
                  >
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <button
                  type="button"
                  aria-label={`Delete fragment ${idx + 1}`}
                  onClick={() => onChange(fragments.filter((_, i) => i !== idx))}
                  className="flex h-7 w-7 items-center justify-center rounded text-slate-muted hover:text-gold"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
