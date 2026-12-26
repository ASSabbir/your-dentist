// Path: components/RemoveButton.js
import { Trash2 } from 'lucide-react';

// One dustbin button for every "remove / delete" action.
export function RemoveButton({ label = 'Remove', ...props }) {
  return (
    <button type="button" className="trashbtn" title={label} aria-label={label} {...props}>
      <Trash2 size={16} />
    </button>
  );
}