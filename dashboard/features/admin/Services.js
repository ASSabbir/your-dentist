import { Crud } from './Crud';

export const Services = ({ user }) => (
  <Crud
    user={user}
    k="services"
    fields={[
      { k: 'name', l: 'Service', r: 1 },
      { k: 'price', l: 'Price (BDT)', t: 'number', r: 1 },
      { k: 'description', l: 'Description (public)' },
    ]}
  />
);
