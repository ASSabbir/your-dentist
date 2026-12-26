import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

export function useAct(fn, ok) {
  const qc = useQueryClient();
  const [err, setErr] = useState('');
  const m = useMutation({
    mutationFn: fn,
    onSuccess: (r) => {
      setErr('');
      qc.invalidateQueries();
      ok && ok(r);
    },
    onError: (e) => setErr(e.message),
  });
  return [m, err, setErr];
}
