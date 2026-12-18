import { useRef } from 'react';
import { Download, FileText, Upload } from 'lucide-react';

type TopBarProps = {
  fileName: string;
  pageCount: number;
  isExporting: boolean;
  onExport: () => void;
  onFileSelected: (file: File) => void;
};

export function TopBar({
  fileName,
  pageCount,
  isExporting,
  onExport,
  onFileSelected,
}: TopBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function handleFileInput(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (file) {
      onFileSelected(file);
    }
  }

  return (
    <header className="top-bar">
      <div className="file-meta">
        <div className="brand-icon">
          <FileText aria-hidden="true" size={19} />
        </div>
        <div>
          <strong>{fileName}</strong>
          <span>
            {pageCount} page{pageCount === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      <div className="top-actions">
        <button
          className="secondary-button"
          type="button"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload aria-hidden="true" size={16} />
          Replace
        </button>
        <button className="primary-button" type="button" disabled={isExporting} onClick={onExport}>
          <Download aria-hidden="true" size={16} />
          {isExporting ? 'Preparing...' : 'Download'}
        </button>
      </div>

      <input
        ref={fileInputRef}
        className="sr-only"
        type="file"
        accept="application/pdf,.pdf"
        onChange={handleFileInput}
      />
    </header>
  );
}

