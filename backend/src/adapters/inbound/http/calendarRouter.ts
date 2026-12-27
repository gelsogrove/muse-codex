import express from 'express';
import { changeCalendar } from '../../../application/changeCalendar';
import { getCalendarSettings } from '../../../application/getCalendarSettings';
import { listCalendarDays } from '../../../application/listCalendarDays';
import { saveCalendarSettings } from '../../../application/saveCalendarSettings';
import { setCalendarDay } from '../../../application/setCalendarDay';
import type { CalendarStore } from '../../../ports/calendarStore';
import type { ChangeStores, InTransaction } from '../../../ports/inTransaction';
import { adminOf } from './adminOf';
import { isMonth, parseCalendarSettings, parseOpen } from './calendarInput';
import { isDay } from './inputChecks';

const BODY_LIMIT = '16kb';

/** Mounted on the /admin router, which has already checked the administrator. */
export function createCalendarRouter(store: CalendarStore, inTransaction: InTransaction<ChangeStores>) {
  const router = express.Router();
  const json = express.json({ limit: BODY_LIMIT });

  router.get('/', async (_request, response) => {
    response.json(await getCalendarSettings(adminOf(response), store));
  });

  router.put('/', json, async (request, response) => {
    const settings = parseCalendarSettings(request.body);
    if (!settings) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    const admin = adminOf(response);
    await changeCalendar(admin, inTransaction, (calendar) => saveCalendarSettings(admin, calendar, settings));
    response.status(204).end();
  });

  router.get('/days', async (request, response) => {
    const { month } = request.query;
    if (!isMonth(month)) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    response.json(await listCalendarDays(adminOf(response), store, month));
  });

  router.put('/days/:day', json, async (request, response) => {
    const { day } = request.params;
    const open = parseOpen(request.body);
    if (!isDay(day) || open === undefined) {
      response.status(400).json({ code: 'INVALID_REQUEST' });
      return;
    }
    const admin = adminOf(response);
    await changeCalendar(admin, inTransaction, (calendar) => setCalendarDay(admin, calendar, day, open));
    response.status(204).end();
  });

  return router;
}
