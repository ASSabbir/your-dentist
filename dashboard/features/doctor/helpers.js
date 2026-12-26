import { useEffect, useState } from 'react';
import { useDebounce } from '@/hooks/useDebounce';

export const dateDotted = (d) =>
  new Date(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka' }).replaceAll('/', '.');

export const EMPTY = { drug: '', dose: '', frequency: '', duration: '', instruction: '' };

export const FIELDS = [
  ['c_o', 'Chief complaint (C/O)'],
  ['hpi', 'History of present illness (HPI)'],
  ['pmh', 'Past medical history (PMH)'],
  ['drugs', 'Current drugs'],
  ['allergy', 'Allergy'],
  ['intraoral', 'Intraoral'],
  ['extraoral', 'Extraoral'],
  ['lymph_node', 'Lymph node'],
  ['investigations', 'Investigations'],
  ['diagnosis', 'Diagnosis'],
  ['treatment_plan', 'Treatment plan'],
  ['referrals', 'Referrals'],
];

export const filled = (items) =>
  items.filter((i) => Object.values(i).some((v) => String(v).trim()));

export const inRange = (iso, from, to) => {
  const d = new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
  return (!from || d >= from) && (!to || d <= to);
};

export const useFilter = () => {
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [state, setState] = useState('');
  const [page, setPage] = useState(0);
  const dq = useDebounce(q.trim().toLowerCase(), 250);
  useEffect(() => setPage(0), [dq, from, to, state]);
  return { q, setQ, from, setFrom, to, setTo, state, setState, page, setPage, dq };
};

export const PG = 15;
