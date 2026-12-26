import { Crud } from './Crud';

export const Doctors = ({ user }) => (
  <Crud
    user={user}
    k="doctors"
    fields={[
      { k: 'name', l: 'Name', r: 1 },
      { k: 'degrees', l: 'Degrees', r: 1 },
      { k: 'designation', l: 'Designation' },
      { k: 'bmdc', l: 'BMDC no.' },
      { k: 'branches', l: 'Branches', t: 'multi', src: 'branches' },
      { k: 'bio', l: 'Biography (public profile)' },
      { k: 'photo', l: 'Photo URL (e.g. /images/doctors/name.jpg)' },
    ]}
  />
);
