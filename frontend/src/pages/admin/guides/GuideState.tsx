import styles from './GuideState.module.scss';

export function GuideState({ active }: { active: boolean }) {
  return <span className={active ? styles.active : styles.inactive}>{active ? 'attiva' : 'disattivata'}</span>;
}
