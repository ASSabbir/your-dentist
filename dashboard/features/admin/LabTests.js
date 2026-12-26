import { Crud } from './Crud';

export const LabTests = ({ user }) => (
  <Crud user={user} k="labTests" fields={[{ k: 'name', l: 'Test name', r: 1 }]} />
);
