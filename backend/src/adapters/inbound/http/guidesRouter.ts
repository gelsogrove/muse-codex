import express from 'express';
import { createGuide } from '../../../application/createGuide';
import { listGuides } from '../../../application/listGuides';
import { setGuideActive } from '../../../application/setGuideActive';
import { updateGuide } from '../../../application/updateGuide';
import type { GuideStore } from '../../../ports/guideStore';
import { adminOf } from './adminOf';
import { parseActive, parseGuideDetails } from './guideInput';
import { parseId } from './inputChecks';

// Room for years of absences.
const BODY_LIMIT = '32kb';

/** Mounted on the /admin router, which has already checked the administrator. */
export function createGuidesRouter(store: GuideStore) {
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
    if (id === undefined || !details) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    await updateGuide(adminOf(response), store, id, details);
    response.status(204).end();
  });

  router.put('/:id/active', json, async (request, response) => {
    const id = parseId(request.params.id);
    const active = parseActive(request.body);
    if (id === undefined || active === undefined) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    await setGuideActive(adminOf(response), store, id, active);
    response.status(204).end();
  });

  return router;
}
