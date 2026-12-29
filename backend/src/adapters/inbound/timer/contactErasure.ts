import { eraseOldContacts } from '../../../application/eraseOldContacts';
import type { ContactEraser } from '../../../ports/contactEraser';

const EVERY = 60 * 60 * 1000;

/**
 * Erases the old contacts now and then every hour, catching up whatever was left behind. A failed run is only logged:
 * the next one tries again. Answers the function that stops it.
 */
export function startContactErasure(eraser: ContactEraser): () => void {
  const run = async () => {
    try {
      const erased = await eraseOldContacts(eraser, new Date());
      // Nothing is written every hour when there is nothing to erase.
      if (erased > 0) {
        console.log(`Contacts erased: ${erased}`);
      }
    } catch (error) {
      // The message of the eraser holds only codes: see its adapter.
      console.error('Contacts not erased:', (error as Error).message);
    }
  };

  void run();
  // The timer alone does not keep the process alive.
  const timer = setInterval(() => void run(), EVERY).unref();
  return () => clearInterval(timer);
}
