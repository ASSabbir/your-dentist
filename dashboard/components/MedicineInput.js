'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { store } from '@/lib/datastore';
import { useDebounce } from '@/hooks/useDebounce';

// Medicine name search: type any part of the name, pick from the list, or keep what you typed.
export function MedicineInput({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const dq = useDebounce(value, 150);
  const { data = [] } = useQuery({
    queryKey: ['med', dq],
    queryFn: () => store.searchMedicines(dq, 8),
    enabled: open,
    placeholderData: keepPreviousData,
  });
  return (
    <div className="combo">
      <input
        value={value}
        placeholder="Medicine (type to search)"
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        autoComplete="off"
      />
      {open && (
        <div className="menu">
          {data.map((m) => (
            <button
              type="button"
              key={m.id}
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(m.name);
                setOpen(false);
              }}
            >
              {m.name}
              {m.generic && <small> · {m.generic}</small>}
            </button>
          ))}
          {value.trim() &&
            !data.some((m) => m.name.toLowerCase() === value.trim().toLowerCase()) && (
              <p className="note" style={{ padding: '6px 10px' }}>
                Not in the list? Keep “{value.trim()}” as typed.
              </p>
            )}
        </div>
      )}
    </div>
  );
}
