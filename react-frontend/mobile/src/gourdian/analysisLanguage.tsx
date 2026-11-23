import {createContext, useContext, useEffect, useRef, useState, type ReactNode} from 'react';
import * as SecureStore from 'expo-secure-store';
import {Button} from './ui';

type Language = 'en' | 'fil';
const key = 'gourdian.analysisLanguage';
const LanguageContext = createContext<{language: Language; choose: (value: Language) => void} | null>(null);

export function AnalysisLanguageProvider({children}: {children: ReactNode}) {
  const [language, setLanguage] = useState<Language>('en');
  const changed = useRef(false);
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    let live = true;
    void SecureStore.getItemAsync(key).then(value => {
      if (live && !changed.current && value === 'fil') setLanguage('fil');
    }).catch(() => {});
    return () => { live = false; };
  }, []);
  function choose(value: Language) {
    changed.current = true;
    setLanguage(value);
    writes.current = writes.current.then(() => SecureStore.setItemAsync(key, value)).catch(() => {});
  }
  return <LanguageContext.Provider value={{language, choose}}>{children}</LanguageContext.Provider>;
}

export function useAnalysisLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('Missing AnalysisLanguageProvider');
  return {...context, t: (english: string, tagalog: string) => context.language === 'fil' ? tagalog : english};
}

export function AnalysisLanguageButton({disabled = false}: {disabled?: boolean}) {
  const {language, choose} = useAnalysisLanguage();
  return <Button secondary disabled={disabled}
    title={language === 'fil' ? 'Tagalog · Lumipat sa English' : 'English · Switch to Tagalog'}
    onPress={() => choose(language === 'fil' ? 'en' : 'fil')}/>;
}
