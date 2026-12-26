import { OldList } from './OldList';
import { Workspace } from './Workspace';

export function OldRecords({ user, go, arg }) {
  return arg ? <Workspace id={arg} user={user} go={go} /> : <OldList user={user} go={go} />;
}
