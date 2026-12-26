import { dateFull, time12 } from '@/lib/format';

export const when = (s) => `${dateFull(s)}, ${time12(s)}`;
