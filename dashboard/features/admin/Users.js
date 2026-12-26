'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';
import { Crud } from './Crud';

const ROLES = ['admin', 'manager', 'doctor', 'lab'];

export const Users = ({ user }) => (
  <>
    <Crud
      user={user}
      k="users"
      fields={[
        { k: 'name', l: 'Name', r: 1 },
        { k: 'role', l: 'Role', t: 'select', o: ROLES, r: 1 },
        { k: 'branchId', l: 'Branch (manager)', t: 'select', src: 'branches' },
        { k: 'doctorId', l: 'Doctor profile', t: 'select', src: 'doctors' },
      ]}
    />
    <ResetPw user={user} />
  </>
);

function ResetPw({ user }) {
  const { data = [] } = useQuery({
    queryKey: ['l-users'],
    queryFn: () => store.list('users'),
  });
  const [id, setId] = useState('');
  const [ok, setOk] = useState('');
  const [m, err] = useAct(
    () => store.resetStaffPassword({ userId: id, actor: user.name }),
    () => {
      setOk('Password reset to the demo password. The user must change it at next sign-in.');
      setId('');
    },
  );
  return (
    <div className="card">
      <h2>Reset a staff password</h2>
      <div className="f">
        <div>
          <label>User</label>
          <select value={id} onChange={(e) => setId(e.target.value)}>
            <option value="">Select</option>
            {data.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} · {u.role}
              </option>
            ))}
          </select>
        </div>
      </div>
      {err && <p className="err">{err}</p>}
      {ok && <p className="ok">{ok}</p>}
      <button className="b" disabled={!id} onClick={() => m.mutate()}>
        Reset password
      </button>
    </div>
  );
}
