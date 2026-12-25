import controls from '../controls.module.scss';

export function GuideState({ active }: { active: boolean }) {
  return (
    <span className={active ? controls.activePill : controls.inactivePill}>{active ? 'attiva' : 'disattivata'}</span>
  );
}
