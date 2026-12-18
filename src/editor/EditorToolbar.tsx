import {
  Edit3,
  MousePointer2,
  Signature,
  Type,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Tool } from '../types';

type EditorToolbarProps = {
  tool: Tool;
  zoom: number;
  onToolSelected: (tool: Tool) => void;
  onSignatureSelected: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
};

export function EditorToolbar({
  tool,
  zoom,
  onToolSelected,
  onSignatureSelected,
  onZoomIn,
  onZoomOut,
}: EditorToolbarProps) {
  return (
    <div className="tool-strip" aria-label="Editor tools">
      <button
        className={tool === 'select' ? 'tool-button active' : 'tool-button'}
        type="button"
        onClick={() => onToolSelected('select')}
        title="Select"
      >
        <MousePointer2 aria-hidden="true" size={17} />
      </button>
      <button
        className={tool === 'text' ? 'tool-button active' : 'tool-button'}
        type="button"
        onClick={() => onToolSelected('text')}
        title="Add text"
      >
        <Type aria-hidden="true" size={18} />
      </button>
      <button
        className={tool === 'editText' ? 'tool-button active' : 'tool-button'}
        type="button"
        onClick={() => onToolSelected('editText')}
        title="Edit original text"
      >
        <Edit3 aria-hidden="true" size={17} />
      </button>
      <button
        className={tool === 'signature' ? 'tool-button active' : 'tool-button'}
        type="button"
        onClick={onSignatureSelected}
        title="Add signature"
      >
        <Signature aria-hidden="true" size={18} />
      </button>
      <span className="tool-divider" />
      <button className="tool-button" type="button" onClick={onZoomOut} title="Zoom out">
        <ZoomOut aria-hidden="true" size={18} />
      </button>
      <span className="zoom-label">{Math.round(zoom * 100)}%</span>
      <button className="tool-button" type="button" onClick={onZoomIn} title="Zoom in">
        <ZoomIn aria-hidden="true" size={18} />
      </button>
    </div>
  );
}

