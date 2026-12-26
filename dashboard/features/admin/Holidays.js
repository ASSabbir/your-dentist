import { Crud } from './Crud';

export const Holidays = ({ user }) => {
  const mgr = user.role === 'manager';
  return (
    <Crud
      user={user}
      archive={false}
      remove
      k="exceptions"
      force={mgr ? { branchId: user.branchId } : {}}
      fields={[
        { k: 'date', l: 'Date', t: 'date', r: 1 },
        { k: 'type', l: 'Type', t: 'select', o: ['holiday', 'slot'], r: 1 },
        { k: 'doctorId', l: 'Doctor', t: 'select', src: 'doctors' },
        ...(mgr ? [] : [{ k: 'branchId', l: 'Branch', t: 'select', src: 'branches' }]),
        { k: 'time', l: 'Slot time HH:MM (type “slot”)' },
        { k: 'note', l: 'Note' },
      ]}
    />
  );
};
