import { statusLabel, type ApplicationStatus } from '../utils/application-status';
import { chips } from './GuardianApplicationsPage.css';

export function ApplicationStatusChip({ status }: { status: ApplicationStatus }) {
  return <span className={chips[status]}>{statusLabel[status]}</span>;
}
