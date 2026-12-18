import { useRef } from 'react';
import { FileText, Upload } from 'lucide-react';
import { Attribution } from '../components/Attribution';

type UploadScreenProps = {
  error: string | null;
  isLoadingPdf: boolean;
  onFileSelected: (file: File) => void;
};

export function UploadScreen({ error, isLoadingPdf, onFileSelected }: UploadScreenProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function handleFileInput(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (file) {
      onFileSelected(file);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const file = event.dataTransfer.files[0];

    if (file) {
      onFileSelected(file);
    }
  }

  return (
    <main className="upload-screen">
      <div className="brand-lockup">
        <FileText aria-hidden="true" size={32} />
        <span>Bad PDF</span>
      </div>

      <section
        className="upload-panel"
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
      >
        <div>
          <p className="eyebrow">Client-side PDF editor</p>
          <h1>Upload a PDF to add text and signatures.</h1>
          <p>
            Edit your document in the browser, place the details you need, then
            download the finished PDF.
          </p>
        </div>

        <div className="drop-zone">
          <Upload aria-hidden="true" size={28} />
          <strong>Drop a PDF here</strong>
          <span>or choose a file from your device</span>
          <button
            className="primary-button"
            type="button"
            disabled={isLoadingPdf}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload aria-hidden="true" size={16} />
            {isLoadingPdf ? 'Opening PDF...' : 'Upload PDF'}
          </button>
        </div>

        {error ? <p className="error-message">{error}</p> : null}

        <input
          ref={fileInputRef}
          className="sr-only"
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFileInput}
        />
      </section>

      <Attribution className="upload-creator" />
    </main>
  );
}

