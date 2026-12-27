import type { Reassignment } from '../../../api/guides';
import { reassignmentText } from './guideText';
import styles from './ReassignmentList.module.scss';

/** The visits that pass to another guide, one per row. */
export function ReassignmentList({ reassignments }: { reassignments: Reassignment[] }) {
  return (
    <ul className={styles.list}>
      {reassignments.map((reassignment) => (
        <li key={reassignment.bookingId}>{reassignmentText(reassignment)}</li>
      ))}
    </ul>
  );
}
