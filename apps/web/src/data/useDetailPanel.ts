import { useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Details eines Katalogeintrags im Seitenpanel, der gewählte Eintrag steht in der Adresse (`?<schluessel>=<id>`), damit
 * sich ein offenes Panel verlinken lässt. Ein zweiter Klick auf dieselbe Kachel schließt; beim Schließen geht der Fokus
 * an die Kachel zurück, die das Panel geöffnet hat.
 */
export function useDetailPanel(schluessel: string) {
  const [params, setParams] = useSearchParams();
  const ausloeser = useRef<HTMLElement | null>(null);
  const offen = params.get(schluessel) ?? '';
  const setze = (id: string) => {
    const neu = new URLSearchParams(params);
    if (id) neu.set(schluessel, id);
    else neu.delete(schluessel);
    setParams(neu, { replace: true });
  };
  return {
    offen,
    waehle: (id: string) => {
      ausloeser.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setze(id === offen ? '' : id);
    },
    schliessen: () => {
      setze('');
      const ziel = ausloeser.current;
      if (ziel) setTimeout(() => ziel.focus(), 0);
    }
  };
}
