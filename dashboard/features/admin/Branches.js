import { Crud } from './Crud';

export const Branches = ({ user }) => (
  <Crud
    user={user}
    k="branches"
    fields={[
      { k: 'name', l: 'Name', r: 1 },
      { k: 'code', l: 'Code (2 letters)', r: 1 },
      { k: 'address', l: 'Address', r: 1 },
      { k: 'phones', l: 'Phones (comma separated)', t: 'list' },
    ]}
  />
);
