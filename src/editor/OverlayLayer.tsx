import { Rnd } from 'react-rnd';
import type { ExistingTextItem, Overlay, Tool } from '../types';

type OverlayLayerProps = {
  activePageOverlays: Overlay[];
  activePageTextItems: ExistingTextItem[];
  editingTextId: string | null;
  selectedOverlayId: string | null;
  tool: Tool;
  onEditText: (overlayId: string | null) => void;
  onSelectOverlay: (overlayId: string) => void;
  onSelectSourceText: (item: ExistingTextItem) => void;
  onUpdateOverlay: (id: string, patch: Partial<Overlay>) => void;
};

export function OverlayLayer({
  activePageOverlays,
  activePageTextItems,
  editingTextId,
  selectedOverlayId,
  tool,
  onEditText,
  onSelectOverlay,
  onSelectSourceText,
  onUpdateOverlay,
}: OverlayLayerProps) {
  return (
    <>
      {activePageTextItems.map((item) => (
        <button
          aria-label={`Edit original text: ${item.text}`}
          className={tool === 'editText' ? 'source-text-hotspot active' : 'source-text-hotspot'}
          key={item.id}
          style={{
            left: item.x,
            top: item.y,
            width: item.width,
            height: item.height,
          }}
          tabIndex={tool === 'editText' ? 0 : -1}
          title={tool === 'editText' ? `Edit: ${item.text}` : undefined}
          type="button"
          onClick={(event) => {
            event.stopPropagation();

            if (tool === 'editText') {
              onSelectSourceText(item);
            }
          }}
        />
      ))}

      {activePageOverlays.map((overlay) => (
        <Rnd
          bounds="parent"
          className={[
            'overlay-box',
            overlay.type === 'text' && overlay.source === 'replacement'
              ? 'replacement-overlay-box'
              : '',
            overlay.id === selectedOverlayId ? 'selected' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          key={overlay.id}
          size={{ width: overlay.width, height: overlay.height }}
          position={{ x: overlay.x, y: overlay.y }}
          onMouseDown={(event: MouseEvent) => {
            event.stopPropagation();
            onSelectOverlay(overlay.id);
          }}
          onDoubleClick={(event: MouseEvent) => {
            event.stopPropagation();

            if (overlay.type === 'text') {
              onEditText(overlay.id);
            }
          }}
          disableDragging={editingTextId === overlay.id}
          onDragStop={(_, data) => onUpdateOverlay(overlay.id, { x: data.x, y: data.y })}
          onResizeStop={(_, __, ref, ___, position) =>
            onUpdateOverlay(overlay.id, {
              width: ref.offsetWidth,
              height: ref.offsetHeight,
              x: position.x,
              y: position.y,
            })
          }
        >
          {overlay.type === 'text' ? (
            editingTextId === overlay.id ? (
              <textarea
                autoFocus
                className="text-overlay text-overlay-input"
                style={{ color: overlay.color, fontSize: overlay.fontSize }}
                value={overlay.text}
                onBlur={() => onEditText(null)}
                onChange={(event) => onUpdateOverlay(overlay.id, { text: event.target.value })}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    event.currentTarget.blur();
                  }
                }}
              />
            ) : (
              <button
                className="text-overlay text-overlay-button"
                style={{ color: overlay.color, fontSize: overlay.fontSize }}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onSelectOverlay(overlay.id);
                }}
              >
                {overlay.text}
              </button>
            )
          ) : (
            <img className="signature-overlay" src={overlay.imageDataUrl} alt="Placed signature" />
          )}
        </Rnd>
      ))}
    </>
  );
}

