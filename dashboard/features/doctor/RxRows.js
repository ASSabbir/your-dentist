// Path: features/doctor/RxRows.js
import { RemoveButton } from '@/components/RemoveButton';
import { MedicineInput } from '@/components/MedicineInput';
import { EMPTY } from './helpers';

const clash = (allergy, items) => {
  const al = (allergy || '')
    .toLowerCase()
    .split(/[,;\n]/)
    .map((x) => x.trim())
    .filter(Boolean);
  return items.filter(
    (i) =>
      i.drug.trim() &&
      al.some(
        (a) => i.drug.toLowerCase().includes(a) || a.includes(i.drug.toLowerCase().split(' ')[0]),
      ),
  );
};

export function RxRows({ items, setItems, allergy }) {
  const up = (i, k, v) => setItems(items.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const hits = clash(allergy, items);
  return (
    <div>
      {' '}
      {hits.length > 0 && (
        <p className="err">
          ⚠ Possible allergy match: {hits.map((h) => h.drug).join(', ')} (allergy on file: {allergy}
          ). Review before prescribing.
        </p>
      )}
      {items.map((it, i) => (
        <div className="rxrow" key={i}>
          <MedicineInput value={it.drug} onChange={(v) => up(i, 'drug', v)} />
          <input
            placeholder="Dose"
            value={it.dose}
            onChange={(e) => up(i, 'dose', e.target.value)}
          />
          <input
            placeholder="Times a day (optional)"
            value={it.frequency}
            onChange={(e) => up(i, 'frequency', e.target.value)}
          />
          <input
            placeholder="Duration"
            value={it.duration}
            onChange={(e) => up(i, 'duration', e.target.value)}
          />
          <input
            placeholder="Instruction"
            value={it.instruction}
            onChange={(e) => up(i, 'instruction', e.target.value)}
          />
          <RemoveButton onClick={() => setItems(items.filter((_, j) => j !== i))} />
        </div>
      ))}
      <button className="b o" onClick={() => setItems([...items, { ...EMPTY }])}>
        Add medicine
      </button>
    </div>
  );
}