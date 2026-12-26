// Path: components/TagInput.js
'use client';
import { Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';

// "Add several by typing and pressing comma / Enter". The value is a plain comma-separated string so it saves exactly like the old text boxes.
export function TagInput({
  value,
  onChange,
  suggestions = [],
  placeholder = 'Type and press comma or Enter',
  listId,
}) {
  const tags = String(value || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  const [t, setT] = useState('');
  const idRef = useRef(Math.random().toString(36).slice(2, 7));
  const id = listId || 'tg' + idRef.current;
  const set = (arr) => onChange(arr.join(', '));
  const add = (raw) => {
    const parts = String(raw)
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
    if (!parts.length) return;
    const out = [...tags];
    parts.forEach((p) => {
      if (!out.some((x) => x.toLowerCase() === p.toLowerCase())) out.push(p);
    });
    set(out);
    setT('');
  };
  return (
    <div className="tagbox" onClick={(e) => e.currentTarget.querySelector('input')?.focus()}>
      {tags.map((x, i) => (
        <span className="tag" key={x + i}>
          {x}
          <button
            type="button"
            aria-label={`Remove ${x}`}
            onClick={() => set(tags.filter((_, j) => j !== i))}
          >
            <Trash2 size={12} />
          </button>
        </span>
      ))}
      <input
        list={id}
        value={t}
        placeholder={tags.length ? '' : placeholder}
        onChange={(e) =>
          e.target.value.includes(',') ? add(e.target.value) : setT(e.target.value)
        }
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            add(t);
          } else if (e.key === 'Backspace' && !t && tags.length) set(tags.slice(0, -1));
        }}
        onBlur={() => add(t)}
      />
      <datalist id={id}>
        {suggestions.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </div>
  );
}