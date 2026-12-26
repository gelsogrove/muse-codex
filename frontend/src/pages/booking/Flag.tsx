import type { ReactNode } from 'react';
import type { Language } from '../../../../backend/src/shared/translate';
import styles from './Flag.module.scss';

/** Three upright bands of the same width. */
const vertical = (left: string, middle: string, right: string) => (
  <>
    <path fill={left} d="M0 0h20v40H0z" />
    <path fill={middle} d="M20 0h20v40H20z" />
    <path fill={right} d="M40 0h20v40H40z" />
  </>
);

// Essential drawings, not emoji: Windows shows two letters in place of a flag emoji.
const DRAWINGS: Record<Language, ReactNode> = {
  it: vertical('#009246', '#fff', '#ce2b37'),
  en: (
    <>
      <path fill="#012169" d="M0 0h60v40H0z" />
      <path stroke="#fff" strokeWidth="8" d="M0 0l60 40M60 0L0 40" />
      <path stroke="#c8102e" strokeWidth="3" d="M0 0l60 40M60 0L0 40" />
      <path stroke="#fff" strokeWidth="13" d="M30 0v40M0 20h60" />
      <path stroke="#c8102e" strokeWidth="8" d="M30 0v40M0 20h60" />
    </>
  ),
  es: (
    <>
      <path fill="#aa151b" d="M0 0h60v40H0z" />
      <path fill="#f1bf00" d="M0 10h60v20H0z" />
    </>
  ),
  fr: vertical('#0055a4', '#fff', '#ef4135'),
  de: (
    <>
      <path fill="#000" d="M0 0h60v14H0z" />
      <path fill="#dd0000" d="M0 13h60v14H0z" />
      <path fill="#ffce00" d="M0 27h60v13H0z" />
    </>
  ),
};

/** Decorative: whoever shows it gives the name of the language. */
export function Flag({ language }: { language: Language }) {
  return (
    <svg className={styles.flag} viewBox="0 0 60 40" data-flag={language} aria-hidden="true" focusable="false">
      {DRAWINGS[language]}
    </svg>
  );
}
