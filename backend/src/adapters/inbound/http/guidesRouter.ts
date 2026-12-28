import express from 'express';
import { changeGuide, type MovedVisit } from '../../../application/changeGuide';
import { createGuide } from '../../../application/createGuide';
import { listGuides } from '../../../application/listGuides';
import { setGuideActive } from '../../../application/setGuideActive';
import { updateGuide } from '../../../application/updateGuide';
import type { GuideStore } from '../../../ports/guideStore';
import type { ChangeStores, InTransaction } from '../../../ports/inTransaction';
import { adminOf } from './adminOf';
import { parseActive, parseGuideDetails, parseSeenReassignments } from './guideInput';
import { parseId } from './inputChecks';

// Room for years of absences.
const BODY_LIMIT = '32kb';

/** Who moved which visit stays in the log, with numbers only: nothing of the visitor or of the guides. */
function logMoves(moves: MovedVisit[], username: string) {
  for (const { bookingId, from, to } of moves) {
    console.log(`Booking moved: ${bookingId} from guide ${from} to ${to} by ${username}`);
  }
}

/** Mounted on the /admin router, which has already checked the administrator. */
export function createGuidesRouter(store: GuideStore, inTransaction: InTransaction<ChangeStores>) {
  const router = express.Router();
  const json = express.json({ limit: BODY_LIMIT });

  router.get('/', async (_request, response) => {
    response.json(await listGuides(adminOf(response), store));
  });

  router.post('/', json, async (request, response) => {
    const details = parseGuideDetails(request.body);
    if (!details) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    await createGuide(adminOf(response), store, details);
    response.status(201).end();
  });

  router.put('/:id', json, async (request, response) => {
    const id = parseId(request.params.id);
    const details = parseGuideDetails(request.body);
    const seen = parseSeenReassignments(request.body);
    if (id === undefined || !details || !seen) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    const admin = adminOf(response);
    const change = (guides: GuideStore) => updateGuide(admin, guides, id, details);
    logMoves(await changeGuide(admin, inTransaction, id, change, seen), admin.username);
    response.status(204).end();
  });

  router.put('/:id/active', json, async (request, response) => {
    const id = parseId(request.params.id);
    const active = parseActive(request.body);
    const seen = parseSeenReassignments(request.body);
    if (id === undefined || active === undefined || !seen) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    const admin = adminOf(response);
    const change = (guides: GuideStore) => setGuideActive(admin, guides, id, active);
    logMoves(await changeGuide(admin, inTransaction, id, change, seen), admin.username);
    response.status(204).end();
  });

  return router;
}
