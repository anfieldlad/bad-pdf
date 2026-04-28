import { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';

type SignatureDialogProps = {
  onCancel: () => void;
  onSave: (imageDataUrl: string) => void;
};

export function SignatureDialog({ onCancel, onSave }: SignatureDialogProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasInk, setHasInk] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');

    if (!canvas || !context) {
      return;
    }

    const scale = window.devicePixelRatio || 1;
    canvas.width = 720 * scale;
    canvas.height = 220 * scale;
    canvas.style.width = '100%';
    canvas.style.height = '220px';
    context.scale(scale, scale);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = 3;
    context.strokeStyle = '#172026';
  }, []);

  function pointForEvent(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const rect = canvas?.getBoundingClientRect();

    if (!rect) {
      return { x: 0, y: 0 };
    }

    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  function startDrawing(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    const point = pointForEvent(event);

    if (!canvas || !context) {
      return;
    }

    canvas.setPointerCapture(event.pointerId);
    context.beginPath();
    context.moveTo(point.x, point.y);
    setIsDrawing(true);
    setHasInk(true);
  }

  function draw(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawing) {
      return;
    }

    const context = canvasRef.current?.getContext('2d');
    const point = pointForEvent(event);

    if (!context) {
      return;
    }

    context.lineTo(point.x, point.y);
    context.stroke();
  }

  function stopDrawing(event: React.PointerEvent<HTMLCanvasElement>) {
    canvasRef.current?.releasePointerCapture(event.pointerId);
    setIsDrawing(false);
  }

  function clearSignature() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');

    if (!canvas || !context) {
      return;
    }

    context.clearRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
  }

  function saveSignature() {
    const imageData = canvasRef.current?.toDataURL('image/png');

    if (imageData) {
      onSave(imageData);
    }
  }

  return (
    <div className="dialog-backdrop" role="dialog" aria-modal="true">
      <section className="signature-dialog">
        <header>
          <div>
            <p className="panel-kicker">Signature</p>
            <h2>Draw your signature</h2>
          </div>
          <button className="icon-button" type="button" onClick={onCancel}>
            <X aria-hidden="true" size={18} />
            <span className="sr-only">Close signature dialog</span>
          </button>
        </header>

        <canvas
          ref={canvasRef}
          className="signature-pad"
          onPointerDown={startDrawing}
          onPointerMove={draw}
          onPointerUp={stopDrawing}
          onPointerCancel={stopDrawing}
        />

        <footer>
          <button className="secondary-button" type="button" onClick={clearSignature}>
            <RotateCcw aria-hidden="true" size={16} />
            Clear
          </button>
          <button
            className="primary-button"
            type="button"
            disabled={!hasInk}
            onClick={saveSignature}
          >
            <Check aria-hidden="true" size={16} />
            Use signature
          </button>
        </footer>
      </section>
    </div>
  );
}

