import { Trash2 } from 'lucide-react';
import type { ExistingTextItem, Overlay, Tool } from '../types';

type PropertiesPanelProps = {
  selectedOverlay: Overlay | null;
  selectedSourceText: ExistingTextItem | null;
  tool: Tool;
  onCreateReplacement: (sourceText: ExistingTextItem, text: string) => void;
  onDeleteSelected: () => void;
  onUpdateOverlay: (id: string, patch: Partial<Overlay>) => void;
};

export function PropertiesPanel({
  selectedOverlay,
  selectedSourceText,
  tool,
  onCreateReplacement,
  onDeleteSelected,
  onUpdateOverlay,
}: PropertiesPanelProps) {
  return (
    <aside className="properties-panel">
      <p className="panel-kicker">Properties</p>

      {!selectedOverlay && !selectedSourceText ? (
        <div className="empty-properties">
          <strong>{tool === 'select' ? 'No element selected' : 'Place element'}</strong>
          <span>
            {tool === 'text'
              ? 'Click the page to add text.'
              : tool === 'editText'
                ? 'Click highlighted original text to replace it.'
              : tool === 'signature'
                ? 'Click the page to place the signature.'
                : 'Select text or a signature to edit it.'}
          </span>
        </div>
      ) : null}

      {selectedSourceText ? (
        <div className="property-stack">
          <div className="replacement-note">
            Selected original text: <strong>{selectedSourceText.text}</strong>
          </div>
          <label>
            Replacement text
            <input
              autoFocus
              defaultValue={selectedSourceText.text}
              onChange={(event) => {
                onCreateReplacement(selectedSourceText, event.target.value);
              }}
            />
          </label>
        </div>
      ) : null}

      {selectedOverlay?.type === 'text' ? (
        <div className="property-stack">
          {selectedOverlay.source === 'replacement' ? (
            <div className="replacement-note">
              Replacing original text: <strong>{selectedOverlay.originalText}</strong>
            </div>
          ) : null}
          <label>
            Text
            <input
              value={selectedOverlay.text}
              onChange={(event) =>
                onUpdateOverlay(selectedOverlay.id, { text: event.target.value })
              }
            />
          </label>
          <label>
            Size
            <input
              type="number"
              min="8"
              max="96"
              value={selectedOverlay.fontSize}
              onChange={(event) =>
                onUpdateOverlay(selectedOverlay.id, {
                  fontSize: Number(event.target.value),
                })
              }
            />
          </label>
          <label>
            Color
            <input
              type="color"
              value={selectedOverlay.color}
              onChange={(event) =>
                onUpdateOverlay(selectedOverlay.id, { color: event.target.value })
              }
            />
          </label>
          <button className="danger-button" type="button" onClick={onDeleteSelected}>
            <Trash2 aria-hidden="true" size={16} />
            Delete text
          </button>
        </div>
      ) : null}

      {selectedOverlay?.type === 'signature' ? (
        <div className="property-stack">
          <div className="signature-preview">
            <img src={selectedOverlay.imageDataUrl} alt="Selected signature" />
          </div>
          <button className="danger-button" type="button" onClick={onDeleteSelected}>
            <Trash2 aria-hidden="true" size={16} />
            Delete signature
          </button>
        </div>
      ) : null}
    </aside>
  );
}

