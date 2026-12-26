import { Crud } from './Crud';

export const Medicines = ({ user }) => (
  <Crud
    user={user}
    k="medicines"
    fields={[{ k: 'name', l: 'Medicine (reference list, not stock)', r: 1 }]}
  />
);
