import { BOOKING_CODE_PATTERN } from '../../../domain/bookingCode';
import { LANGUAGES } from '../../../domain/guides';
import { bookableDays, museumTime } from '../../../domain/museumTime';
import { TARIFFS, VISITOR_TARIFFS } from '../../../domain/pricing';
import { MAX_ID } from './inputChecks';
import { MAX_CAPACITY, MAX_COUNT, MAX_PRICE } from './pricesAndLimitsInput';

const healthResponse = (status: 'ok' | 'unavailable') => ({
  content: {
    'application/json': {
      schema: {
        type: 'object',
        required: ['status'],
        properties: { status: { type: 'string', enum: [status] } },
      },
    },
  },
});

const errorResponse = (description: string, ...codes: string[]) => ({
  description,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        required: ['code'],
        properties: { code: { type: 'string', enum: codes } },
      },
    },
  },
});

const internalError = errorResponse('Internal error', 'INTERNAL_ERROR');

const adminErrors = {
  '401': errorResponse('No session, or an unknown or expired one', 'UNAUTHENTICATED'),
  '403': errorResponse('The user is not an administrator', 'FORBIDDEN'),
  '500': internalError,
};

const bodyErrors = {
  '413': errorResponse('The body is too large', 'INVALID_REQUEST'),
  '415': errorResponse('Unsupported charset or encoding', 'INVALID_REQUEST'),
};

const jsonContent = (schema: object) => ({ content: { 'application/json': { schema } } });

const daysWithBookings = {
  description: 'Booked visits to come would be left out; nothing changes',
  ...jsonContent({
    type: 'object',
    required: ['code', 'days'],
    properties: {
      code: { type: 'string', enum: ['DAYS_WITH_BOOKINGS'] },
      days: {
        type: 'array',
        items: { type: 'string', format: 'date' },
        description: 'The days of those visits, in order',
        example: ['2027-01-12', '2027-01-14'],
      },
    },
  }),
};

const time = { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', example: '09:30' };
const yearlyDate = { type: 'string', pattern: '^\\d{2}-\\d{2}$', description: 'MM-DD', example: '07-01' };
const timeRange = { type: 'object', required: ['from', 'to'], properties: { from: time, to: time } };

const period = {
  type: 'object',
  required: [
    'name',
    'startsOn',
    'endsOn',
    'holidaysOnly',
    'morning',
    'afternoon',
    'slotStarts',
    'closedWeekday',
    'closedWeekdayExceptMonth',
  ],
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 100 },
    startsOn: yearlyDate,
    endsOn: { ...yearlyDate, description: 'MM-DD, included; it can be before startsOn (over the new year)' },
    holidaysOnly: { type: 'boolean', description: 'Used only on holidays' },
    morning: timeRange,
    afternoon: timeRange,
    slotStarts: { type: 'array', minItems: 1, items: time, description: 'Starts of the 60 minute visits' },
    closedWeekday: { type: 'integer', minimum: 0, maximum: 6, nullable: true, description: '0 Sunday, 1 Monday' },
    closedWeekdayExceptMonth: {
      type: 'integer',
      minimum: 1,
      maximum: 12,
      nullable: true,
      description: 'Month in which the weekly closing day does not apply',
    },
  },
};

const calendarDay = {
  type: 'object',
  required: ['day', 'slots'],
  properties: { day: { type: 'string', format: 'date' }, slots: { type: 'array', items: time } },
};

const freeGuide = {
  type: 'object',
  required: ['id', 'name', 'language'],
  properties: {
    id: { type: 'integer' },
    name: { type: 'string', description: 'First name only' },
    language: { type: 'string', enum: [...LANGUAGES] },
  },
};

const bookableDay = {
  type: 'object',
  required: ['day', 'slots'],
  properties: {
    day: { type: 'string', format: 'date' },
    slots: {
      type: 'array',
      items: {
        type: 'object',
        required: ['start', 'guides'],
        properties: {
          start: time,
          guides: {
            type: 'array',
            items: freeGuide,
            description:
              'The free guides, one item per guide and language, by language and then number. Empty: the visit ' +
              'can still be booked without a guide',
          },
          seatsLeft: {
            type: 'integer',
            minimum: 1,
            description:
              'People who still fit, only when fewer than the largest group; absent otherwise. A full slot is not listed',
            example: 3,
          },
        },
      },
    },
  },
};

const calendarSettings = {
  type: 'object',
  required: ['periods', 'specialClosures'],
  properties: {
    periods: {
      type: 'array',
      items: period,
      description: 'Every day of the year has exactly one period with holidaysOnly false',
    },
    specialClosures: {
      type: 'array',
      uniqueItems: true,
      items: { type: 'string', pattern: '^(easter|\\d{2}-\\d{2})$' },
      description: 'Yearly closures: MM-DD or easter',
    },
  },
};

const availableStart = {
  type: 'object',
  required: ['weekday', 'start'],
  properties: {
    weekday: { type: 'integer', minimum: 0, maximum: 6, description: '0 Sunday, 1 Monday' },
    start: time,
  },
};

const absence = {
  type: 'object',
  required: ['from', 'to'],
  description: 'Whole days, both included; to is not before from',
  properties: { from: { type: 'string', format: 'date' }, to: { type: 'string', format: 'date' } },
};

const guideName = { type: 'string', minLength: 1, maxLength: 100, description: 'Not made of spaces only' };

const guideDetails = {
  type: 'object',
  required: ['firstName', 'lastName', 'phone', 'email', 'languages', 'availability', 'absences'],
  properties: {
    firstName: guideName,
    lastName: guideName,
    phone: {
      type: 'string',
      pattern: '^$|^(?=.*\\d)\\+?[\\d ]{6,20}$',
      description: 'Empty, or 6-20 digits and spaces after an optional +',
      example: '+39 333 1234567',
    },
    email: { type: 'string', maxLength: 254, description: 'Empty, or an email address' },
    languages: {
      type: 'array',
      minItems: 1,
      uniqueItems: true,
      items: { type: 'string', enum: [...LANGUAGES] },
    },
    availability: {
      type: 'array',
      uniqueItems: true,
      items: availableStart,
      description: 'Days and visit starts, the same every week',
    },
    absences: { type: 'array', items: absence },
  },
};

const guide = {
  allOf: [
    {
      type: 'object',
      required: ['id', 'active'],
      properties: { id: { type: 'integer' }, active: { type: 'boolean' } },
    },
    guideDetails,
  ],
};

const guideId = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', minimum: 1, maximum: MAX_ID },
};

const guideNotFound = errorResponse('There is no such guide', 'GUIDE_NOT_FOUND');

// What a reassignment and its confirmation have in common.
const movedVisit = {
  bookingId: { type: 'integer', minimum: 1, maximum: MAX_ID },
  day: { type: 'string', format: 'date' },
  start: time,
};

const seenReassignments = {
  type: 'array',
  description:
    'The moves the administrator has seen in a REASSIGNMENTS_NOT_CONFIRMED answer, to confirm them; absent: none',
  items: {
    type: 'object',
    required: ['bookingId', 'day', 'start', 'guideId'],
    properties: { ...movedVisit, guideId: { type: 'integer', minimum: 1, maximum: MAX_ID } },
  },
};

const noOtherGuide = {
  type: 'object',
  required: ['code', 'slots'],
  properties: {
    code: { type: 'string', enum: ['NO_OTHER_GUIDE'] },
    slots: {
      type: 'array',
      description: 'The slots of the visits that no other guide can lead, in order of day and time',
      items: { type: 'object', required: ['day', 'start'], properties: { day: movedVisit.day, start: time } },
    },
  },
};

const reassignmentsNotConfirmed = {
  type: 'object',
  required: ['code', 'reassignments'],
  properties: {
    code: { type: 'string', enum: ['REASSIGNMENTS_NOT_CONFIRMED'] },
    reassignments: {
      type: 'array',
      description: 'All the visits that would move, in order of day and time, with the guide who would lead them',
      items: {
        type: 'object',
        required: ['bookingId', 'day', 'start', 'contactName', 'guide'],
        properties: {
          ...movedVisit,
          contactName: { type: 'string' },
          guide: {
            type: 'object',
            required: ['id', 'firstName', 'lastName'],
            properties: { id: { type: 'integer' }, firstName: guideName, lastName: guideName },
          },
        },
      },
    },
  },
};

const visitsOfTheGuide = {
  description:
    'Booked visits to come cannot stay with the guide, and either no other guide can lead one of them or the moves ' +
    'have not been confirmed; nothing changes',
  ...jsonContent({ oneOf: [noOtherGuide, reassignmentsNotConfirmed] }),
};

const price = { type: 'integer', minimum: 0, maximum: MAX_PRICE, description: 'Euro cents' };
const count = { type: 'integer', minimum: 1, maximum: MAX_COUNT };

const pricesAndLimits = {
  type: 'object',
  required: ['prices', 'groupLimits', 'maxSimultaneousVisits', 'slotCapacity'],
  properties: {
    prices: {
      type: 'object',
      required: ['full', 'reduced', 'youth', 'school', 'guideFee'],
      properties: { full: price, reduced: price, youth: price, school: price, guideFee: price },
    },
    groupLimits: {
      type: 'object',
      required: ['min', 'max'],
      description: 'Participants of a group; min is not higher than max',
      properties: { min: count, max: count },
    },
    maxSimultaneousVisits: { ...count, nullable: true, description: 'Visits with a guide at once; null: only the free guides count' },
    slotCapacity: {
      type: 'integer',
      minimum: 1,
      maximum: MAX_CAPACITY,
      description: 'People in the same slot, with and without a guide; the bookings already made stay when it is lowered',
      example: 50,
    },
  },
};

// A Tuesday at least a week ahead, so that «Try it out» works whenever the server was started.
const exampleDay = bookableDays(museumTime(new Date()).day)
  .slice(7)
  .find((day) => new Date(day).getUTCDay() === 2);

const tariff = { type: 'string', enum: [...VISITOR_TARIFFS] };
const cents = { type: 'integer', minimum: 0, description: 'Euro cents' };

const tariffList = {
  type: 'object',
  required: ['tariffs', 'groupLimits'],
  properties: {
    tariffs: {
      type: 'array',
      description: 'The tariffs of the visitors, always in this order; schools book through the museum',
      items: {
        type: 'object',
        required: ['tariff', 'ticketPrice', 'guideFee'],
        properties: { tariff, ticketPrice: cents, guideFee: cents },
      },
    },
    groupLimits: {
      type: 'object',
      required: ['min', 'max'],
      description: 'The minimum applies only to a booking with a guide',
      properties: { min: count, max: count },
    },
  },
};

const bookingRequest = {
  type: 'object',
  required: ['requestId', 'day', 'start', 'participants', 'contact', 'total'],
  description: 'guideId and language go together: both for a guided visit, neither without a guide',
  properties: {
    requestId: {
      type: 'string',
      format: 'uuid',
      description: 'A UUID v4 of the client: the same one sent again returns the booking already made, with 200',
    },
    day: { type: 'string', format: 'date' },
    start: time,
    guideId: { type: 'integer', minimum: 1, maximum: MAX_ID, description: 'One of the free guides of /slots' },
    language: { type: 'string', enum: [...LANGUAGES], description: 'The language of the guided visit' },
    participants: {
      type: 'object',
      description: 'People per tariff, a missing one is 0; at least one person in all',
      additionalProperties: false,
      properties: Object.fromEntries(VISITOR_TARIFFS.map((name) => [name, { type: 'integer', minimum: 0 }])),
    },
    contact: {
      type: 'object',
      required: ['name', 'email', 'phone'],
      properties: {
        name: guideName,
        email: { type: 'string', format: 'email', maxLength: 254 },
        phone: {
          type: 'string',
          pattern: '^(?=.*\\d)\\+?[\\d ]{6,20}$',
          description: '6-20 digits and spaces after an optional +',
        },
      },
    },
    total: { ...cents, description: 'Euro cents the visitor has seen: compared with the server total, never saved' },
    pageLanguage: {
      type: 'string',
      enum: [...LANGUAGES],
      description: 'The language of the page, for the confirmation email; English when absent. Not saved',
    },
  },
  example: {
    requestId: '3f8b2c1a-5d4e-4f6a-9b7c-8d9e0f1a2b3c',
    day: exampleDay,
    // Without a guide, so that it works on any database.
    start: '10:00',
    participants: { full: 3, reduced: 1 },
    contact: { name: 'Anna Prova', email: 'anna.prova@example.com', phone: '+39 333 1234567' },
    total: 2600,
    pageLanguage: 'it',
  },
};

const booking = {
  type: 'object',
  required: ['day', 'start', 'language', 'participants', 'total', 'guideName', 'code'],
  properties: {
    day: { type: 'string', format: 'date' },
    start: time,
    language: { type: 'string', enum: [...LANGUAGES], nullable: true, description: 'null without a guide' },
    participants: { type: 'integer', minimum: 1, description: 'People in all' },
    total: cents,
    guideName: { type: 'string', nullable: true, description: 'First name only; null without a guide' },
    code: {
      type: 'string',
      pattern: BOOKING_CODE_PATTERN.source,
      description: 'The content of the QR code, as good as a ticket; the same for the same requestId',
      example: '7K3M-9QXT-2BFW',
    },
  },
};

const people = { type: 'integer', minimum: 0 };

// What the list and the detail of the administrator have in common.
const adminVisit = {
  id: { type: 'integer' },
  start: time,
  participants: { type: 'integer', minimum: 1, description: 'People in all' },
  guide: {
    type: 'object',
    nullable: true,
    description: 'null without a guide',
    required: ['firstName', 'lastName'],
    properties: { firstName: { type: 'string' }, lastName: { type: 'string' } },
  },
  language: { type: 'string', enum: [...LANGUAGES], nullable: true, description: 'null without a guide' },
};

const cancelled = { type: 'boolean', enum: [true], description: 'Only in a cancelled booking' };
const entered = { type: 'boolean', enum: [true], description: 'Only if the group has entered' };

// Twelve months after the visit the system erases who booked it.
const ERASED = 'Empty when the visit is more than 12 months old: the contacts are then erased';

const listedBooking = {
  type: 'object',
  required: ['id', 'start', 'contactName', 'participants', 'guide', 'language', 'total'],
  properties: {
    ...adminVisit,
    contactName: { type: 'string', description: ERASED },
    total: cents,
    cancelled,
    entered,
  },
};

const paymentItem = { people, price: cents, amount: cents };

const payment = {
  type: 'object',
  required: ['status', 'paidOn', 'tickets', 'guideFee', 'total'],
  description: 'With the prices saved in the booking; the items add up to the total. Not a tax invoice',
  properties: {
    status: { type: 'string', enum: ['paid'] },
    paidOn: {
      type: 'string',
      format: 'date',
      nullable: true,
      description: 'Day of the payment in the time of Rossano; null for bookings older than its recording',
    },
    tickets: {
      type: 'array',
      description: 'The tariffs with at least one person',
      items: {
        type: 'object',
        required: ['tariff', 'people', 'price', 'amount'],
        properties: { tariff: { type: 'string', enum: [...TARIFFS] }, ...paymentItem },
      },
    },
    guideFee: {
      type: 'object',
      nullable: true,
      description: 'null without a guide; children under 7 are not counted',
      required: ['people', 'price', 'amount'],
      properties: paymentItem,
    },
    total: cents,
  },
};

const bookingDetail = {
  type: 'object',
  required: ['id', 'day', 'start', 'participants', 'contact', 'guide', 'language', 'code', 'payment'],
  properties: {
    ...adminVisit,
    guide: {
      ...adminVisit.guide,
      required: ['id', ...adminVisit.guide.required],
      properties: { id: { type: 'integer' }, ...adminVisit.guide.properties },
    },
    day: { type: 'string', format: 'date' },
    contact: {
      type: 'object',
      required: ['name', 'email', 'phone'],
      properties: {
        name: { type: 'string', description: ERASED },
        email: { type: 'string', description: ERASED },
        phone: { type: 'string', description: ERASED },
      },
    },
    code: { type: 'string', pattern: BOOKING_CODE_PATTERN.source, example: '7K3M-9QXT-2BFW' },
    payment,
    cancelled,
  },
};

const amendedFields = ['day', 'start', 'guideId', 'language'] as const;

const adminBookingRequest = {
  type: 'object',
  required: ['requestId', 'day', 'start', 'participants', 'contact', 'total'],
  description: 'guideId and language go together: both for a guided visit, neither without a guide',
  properties: {
    ...Object.fromEntries(
      (['requestId', ...amendedFields] as const).map((name) => [name, bookingRequest.properties[name]]),
    ),
    participants: {
      type: 'object',
      description: 'People per tariff, schools included; a missing one is 0, at least one person in all',
      additionalProperties: false,
      properties: Object.fromEntries(TARIFFS.map((name) => [name, { type: 'integer', minimum: 0, maximum: 999 }])),
    },
    contact: {
      type: 'object',
      required: ['name', 'email', 'phone'],
      properties: {
        ...bookingRequest.properties.contact.properties,
        email: {
          type: 'string',
          maxLength: 254,
          description: 'An email address, or empty when there is none: then no email is sent',
        },
      },
    },
    total: { ...cents, description: 'Euro cents the administrator has seen: compared with the server total' },
    confirmed: {
      type: 'boolean',
      description: 'true books a group outside the limits; any other value does not count',
    },
  },
  example: {
    requestId: '8d9e0f1a-2b3c-4f6a-9b7c-3f8b2c1a5d4e',
    day: exampleDay,
    start: '10:00',
    participants: { school: 25, full: 2 },
    contact: { name: 'Scuola Esempio', email: '', phone: '+39 000 0000000' },
    total: 8900,
    confirmed: true,
  },
};

// A change asks what a new booking does, without the number of a request.
const withoutRequestId = (fields: object) =>
  Object.fromEntries(Object.entries(fields).filter(([name]) => name !== 'requestId'));

const bookingAmendment = {
  ...adminBookingRequest,
  required: adminBookingRequest.required.filter((name) => name !== 'requestId'),
  properties: {
    ...withoutRequestId(adminBookingRequest.properties),
    total: {
      ...cents,
      description: 'Euro cents the administrator has seen: compared with the server total, at the saved prices',
    },
  },
  example: withoutRequestId(adminBookingRequest.example),
};

const bookingNumber = { type: 'object', required: ['id'], properties: { id: { type: 'integer', example: 43 } } };

const bookingOptions = {
  type: 'object',
  required: ['slots', 'tariffs', 'groupLimits'],
  properties: {
    slots: {
      type: 'array',
      description: 'The starts not yet begun; empty for a closed day or a day gone by',
      items: {
        type: 'object',
        required: ['start', 'guides', 'seatsLeft'],
        properties: {
          start: time,
          seatsLeft: { type: 'integer', minimum: 0, description: 'People who still fit; 0 when full', example: 40 },
          guides: {
            type: 'array',
            description: 'The free guides, one item per guide and language, by language and then number',
            items: {
              type: 'object',
              required: ['id', 'firstName', 'lastName', 'language'],
              properties: {
                id: { type: 'integer' },
                firstName: { type: 'string' },
                lastName: { type: 'string' },
                language: { type: 'string', enum: [...LANGUAGES] },
              },
            },
          },
        },
      },
    },
    tariffs: {
      type: 'array',
      description: 'All six tariffs, schools included, always in this order',
      items: {
        type: 'object',
        required: ['tariff', 'ticketPrice', 'guideFee'],
        properties: { tariff: { type: 'string', enum: [...TARIFFS] }, ticketPrice: cents, guideFee: cents },
      },
    },
    groupLimits: tariffList.properties.groupLimits,
  },
};

const entranceRequest = {
  required: true,
  description: 'At most 1 KB. The code is in the body only, never in an address',
  ...jsonContent({
    type: 'object',
    required: ['code'],
    properties: {
      code: {
        type: 'string',
        description: 'Any case, with or without spaces and hyphens; O counts as 0, I and L as 1',
        example: '7k3m 9qxt 2bfw',
      },
    },
  }),
};

const admitted = {
  type: 'object',
  required: ['start', 'contactName', 'participants', 'guide'],
  properties: {
    start: time,
    contactName: { type: 'string' },
    participants: { type: 'integer', minimum: 1, description: 'People in all' },
    guide: adminVisit.guide,
  },
};

// The details of a refusal: nothing about the visitor.
const refusal = (code: string, details: Record<string, object> = {}) => ({
  type: 'object',
  required: ['code', ...Object.keys(details)],
  properties: { code: { type: 'string', enum: [code] }, ...details },
});

const visitDay = { type: 'string', format: 'date' };

const entranceErrors = {
  '400': errorResponse('Not the shape of a code, or an invalid body', 'INVALID_REQUEST'),
  '401': errorResponse('No session, or an unknown or expired one', 'UNAUTHENTICATED'),
  '403': errorResponse('The user is not an operator', 'FORBIDDEN'),
  '404': errorResponse('No booking has this code', 'BOOKING_NOT_FOUND'),
  '409': {
    description:
      'The group cannot get in; the first reason that applies, in this order: cancelled, already in, another day, ' +
      'another time (from 30 minutes before the start to the last minute of the visit)',
    ...jsonContent({
      oneOf: [
        refusal('BOOKING_CANCELLED'),
        refusal('ALREADY_ENTERED', {
          enteredOn: { ...visitDay, description: 'In the time of Rossano' },
          enteredAt: time,
        }),
        refusal('ENTRANCE_OTHER_DAY', { day: visitDay, start: time }),
        refusal('ENTRANCE_OTHER_TIME', { day: visitDay, start: time }),
      ],
    }),
  },
  ...bodyErrors,
  '500': internalError,
};

const visits = { type: 'integer', minimum: 0 };
const month = { type: 'string', pattern: '^\\d{4}-\\d{2}$', description: 'YYYY-MM', example: '2027-01' };

const listOf = (properties: Record<string, object>, description?: string) => ({
  type: 'array',
  description,
  items: { type: 'object', required: Object.keys(properties), properties },
});

const statistics = {
  type: 'object',
  required: ['visitors', 'bookings', 'revenue', 'months', 'languages', 'tariffs', 'guides'],
  properties: {
    visitors: people,
    bookings: { type: 'integer', minimum: 0 },
    revenue: { ...cents, description: 'Euro cents: the sum of the totals saved in the bookings' },
    months: listOf({ month, visitors: people }, 'Every month of the period, in order'),
    languages: listOf({ language: { type: 'string', enum: [...LANGUAGES] }, visits }, 'Always the five languages'),
    tariffs: listOf(
      { tariff: { type: 'string', enum: ['full', 'reduced', 'youth', 'school', 'free'] }, people },
      'Always the five items; free is children under 7 and people with a disability together',
    ),
    guides: listOf(
      { id: { type: 'integer' }, firstName: { type: 'string' }, lastName: { type: 'string' }, visits },
      'The guides with at least one visit, the busiest first, then by number',
    ),
  },
};

const periodDay = (name: 'from' | 'to', example: string) => ({
  name,
  in: 'query',
  required: true,
  schema: { type: 'string', format: 'date' },
  example,
});

export const openApiDocument = {
  openapi: '3.0.3',
  info: { title: 'Museum guided tours API', version: '1.0.0' },
  components: {
    securitySchemes: { session: { type: 'apiKey', in: 'cookie', name: 'session' } },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Tells whether the backend can reach the database',
        responses: {
          '200': { description: 'The database is reachable', ...healthResponse('ok') },
          '503': { description: 'The database is not reachable', ...healthResponse('unavailable') },
        },
      },
    },
    '/slots': {
      get: {
        summary: 'Returns the visits a visitor can book, from today to three months later, with the free guides',
        responses: {
          '200': {
            description: 'Every day of the window in the time of Rossano; no slots means nothing to book',
            ...jsonContent({ type: 'array', items: bookableDay }),
          },
          '500': internalError,
        },
      },
    },
    '/tariffs': {
      get: {
        summary: 'Returns what a visitor pays per person, and how big a group can be',
        responses: {
          '200': { description: 'Tariffs and group limits', ...jsonContent(tariffList) },
          '500': internalError,
        },
      },
    },
    '/bookings': {
      post: {
        summary: 'Books a visit, with the guide chosen or without, and records the simulated payment',
        requestBody: { required: true, ...jsonContent(bookingRequest) },
        responses: {
          '200': {
            description: 'The booking made earlier by the same requestId, as it was; nothing new is saved',
            ...jsonContent(booking),
          },
          '201': {
            description:
              'Booked now. A confirmation email with the PDF is sent to the contact, without waiting for it: ' +
              'the answer does not tell whether it leaves',
            ...jsonContent(booking),
          },
          '400': errorResponse(
            'Missing or invalid data, or a group outside the limits; nothing is saved',
            'INVALID_REQUEST',
            'GROUP_SIZE_OUT_OF_LIMITS',
          ),
          '409': errorResponse(
            'The visit cannot be booked any more, the slot has not enough seats left, the guide cannot lead it, ' +
              'the total is not the one of the current prices, or the booking already made by this requestId has ' +
              'been cancelled',
            'BOOKING_CANCELLED',
            'SLOT_NOT_AVAILABLE',
            'NOT_ENOUGH_SEATS',
            'GUIDE_NOT_AVAILABLE',
            'TOTAL_CHANGED',
          ),
          ...bodyErrors,
          '500': internalError,
        },
      },
    },
    '/session': {
      post: {
        summary: 'Logs in and opens a session that lasts 8 hours',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['username', 'password'],
                properties: {
                  username: { type: 'string', minLength: 1, maxLength: 100 },
                  password: { type: 'string', minLength: 1, maxLength: 200, format: 'password' },
                },
              },
            },
          },
        },
        responses: {
          '204': {
            description: 'Logged in',
            headers: {
              'Set-Cookie': {
                description: 'The session cookie: HttpOnly, Secure, SameSite=Strict',
                schema: { type: 'string' },
              },
            },
          },
          '400': errorResponse('Missing or invalid fields, or a body that is not JSON', 'INVALID_REQUEST'),
          '401': errorResponse('Wrong username or password', 'INVALID_CREDENTIALS'),
          '413': errorResponse('The body is too large', 'INVALID_REQUEST'),
          '415': errorResponse('Unsupported charset or encoding', 'INVALID_REQUEST'),
          '429': errorResponse('More than 5 attempts in 15 minutes for this username', 'TOO_MANY_ATTEMPTS'),
          '500': internalError,
        },
      },
      delete: {
        summary: 'Logs out: the session is deleted from the server',
        responses: {
          '204': { description: 'Logged out, also when there was no valid session' },
          '500': internalError,
        },
      },
    },
    '/operator/me': {
      get: {
        summary: 'Returns the logged in operator',
        security: [{ session: [] }],
        responses: {
          '200': {
            description: 'The operator',
            ...jsonContent({ type: 'object', required: ['username'], properties: { username: { type: 'string' } } }),
          },
          '401': errorResponse('No session, or an unknown or expired one', 'UNAUTHENTICATED'),
          '403': errorResponse('The user is not an operator', 'FORBIDDEN'),
          '500': internalError,
        },
      },
    },
    '/operator/entrance-checks': {
      post: {
        summary: 'Tells whether the group of a booking code can get in now; changes nothing',
        security: [{ session: [] }],
        requestBody: entranceRequest,
        responses: {
          '200': { description: 'The group can get in', ...jsonContent(admitted) },
          ...entranceErrors,
        },
      },
    },
    '/operator/entrances': {
      post: {
        summary: 'Records the entrance of a group, once, after making every check again',
        security: [{ session: [] }],
        requestBody: entranceRequest,
        responses: {
          '204': { description: 'Recorded' },
          ...entranceErrors,
        },
      },
    },
    '/admin/me': {
      get: {
        summary: 'Returns the logged in administrator',
        security: [{ session: [] }],
        responses: {
          '200': {
            description: 'The administrator',
            content: {
              'application/json': {
                schema: { type: 'object', required: ['username'], properties: { username: { type: 'string' } } },
              },
            },
          },
          '401': errorResponse('No session, or an unknown or expired one', 'UNAUTHENTICATED'),
          '403': errorResponse('The user is not an administrator', 'FORBIDDEN'),
          '500': internalError,
        },
      },
    },
    '/admin/bookings': {
      get: {
        summary:
          'Returns the bookings of a day, the cancelled ones last, then by time and as they were made, without ' +
          'contacts, tariffs or codes; a day closed afterwards still shows them',
        security: [{ session: [] }],
        parameters: [
          { name: 'day', in: 'query', required: true, schema: { type: 'string', format: 'date' }, example: exampleDay },
        ],
        responses: {
          '200': { description: 'The bookings of the day', ...jsonContent({ type: 'array', items: listedBooking }) },
          '400': errorResponse('Missing or invalid day', 'INVALID_REQUEST'),
          ...adminErrors,
        },
      },
      post: {
        summary:
          'Books for someone, with the simulated payment: no limit of months ahead, and a group outside the ' +
          'limits can be confirmed',
        security: [{ session: [] }],
        requestBody: { required: true, ...jsonContent(adminBookingRequest) },
        responses: {
          '200': { description: 'The booking made earlier by the same requestId', ...jsonContent(bookingNumber) },
          '201': {
            description:
              'Booked now. With an address, the confirmation email of the visitors is sent in Italian, within ' +
              'the same limits, without waiting for it',
            ...jsonContent(bookingNumber),
          },
          '400': errorResponse(
            'Missing or invalid data, or a group outside the limits without the confirmation; nothing is saved',
            'INVALID_REQUEST',
            'GROUP_SIZE_OUT_OF_LIMITS',
          ),
          '409': errorResponse(
            'The visit cannot be booked, the slot has not enough seats left (no confirmation goes beyond them), the ' +
              'guide cannot lead it, or the total is not the one of the current prices',
            'SLOT_NOT_AVAILABLE',
            'NOT_ENOUGH_SEATS',
            'GUIDE_NOT_AVAILABLE',
            'TOTAL_CHANGED',
          ),
          ...adminErrors,
          ...bodyErrors,
        },
      },
    },
    '/admin/booking-options': {
      get: {
        summary: 'Returns what the administrator can choose from to book in a day',
        security: [{ session: [] }],
        parameters: [
          { name: 'day', in: 'query', required: true, schema: { type: 'string', format: 'date' }, example: exampleDay },
          {
            name: 'booking',
            in: 'query',
            required: false,
            description:
              'The booking being changed: its seats and its guide count as free, and the tariffs have the prices ' +
              'saved in it',
            schema: { type: 'integer', minimum: 1, maximum: MAX_ID },
          },
        ],
        responses: {
          '200': { description: 'Starts, free guides, tariffs and group limits', ...jsonContent(bookingOptions) },
          '400': errorResponse('Missing or invalid day, or an invalid booking number', 'INVALID_REQUEST'),
          '404': errorResponse('There is no such booking', 'BOOKING_NOT_FOUND'),
          ...adminErrors,
        },
      },
    },
    '/admin/bookings/{id}': {
      get: {
        summary: 'Returns one booking, cancelled or not, with its contact, code and payment',
        security: [{ session: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1, maximum: MAX_ID } },
        ],
        responses: {
          '200': { description: 'The booking', ...jsonContent(bookingDetail) },
          '400': errorResponse('Invalid number', 'INVALID_REQUEST'),
          '404': errorResponse('There is no such booking', 'BOOKING_NOT_FOUND'),
          ...adminErrors,
        },
      },
      put: {
        summary:
          'Changes a booking, at the prices saved in it: the code and the payment stay, and no email is sent. A ' +
          'change of the contact only is always saved; any other follows the rules of a new booking, without ' +
          'counting the booking itself. Whoever saves last wins',
        security: [{ session: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1, maximum: MAX_ID } },
        ],
        requestBody: { required: true, ...jsonContent(bookingAmendment) },
        responses: {
          '204': { description: 'Saved' },
          '400': errorResponse(
            'Invalid number, missing or invalid data, or a group outside the limits without the confirmation',
            'INVALID_REQUEST',
            'GROUP_SIZE_OUT_OF_LIMITS',
          ),
          '404': errorResponse('There is no such booking', 'BOOKING_NOT_FOUND'),
          '409': errorResponse(
            'The booking is cancelled, the visit cannot be booked, the slot has not enough seats left, the guide ' +
              'cannot lead it, or the total is not the one of the saved prices',
            'BOOKING_CANCELLED',
            'SLOT_NOT_AVAILABLE',
            'NOT_ENOUGH_SEATS',
            'GUIDE_NOT_AVAILABLE',
            'TOTAL_CHANGED',
          ),
          ...adminErrors,
          ...bodyErrors,
        },
      },
    },
    '/admin/bookings/{id}/status': {
      put: {
        summary:
          'Cancels a booking whose visit has not begun: its guide and seats are free again. A cancelled booking ' +
          'is not restored, and no email is sent',
        security: [{ session: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1, maximum: MAX_ID } },
        ],
        requestBody: {
          required: true,
          ...jsonContent({
            type: 'object',
            required: ['status'],
            properties: { status: { type: 'string', enum: ['cancelled'] } },
          }),
        },
        responses: {
          '204': { description: 'Cancelled, now or earlier' },
          '400': errorResponse('Invalid number, or a status other than cancelled', 'INVALID_REQUEST'),
          '404': errorResponse('There is no such booking', 'BOOKING_NOT_FOUND'),
          '409': errorResponse('The visit has begun or is past; nothing changes', 'VISIT_ALREADY_STARTED'),
          ...adminErrors,
          ...bodyErrors,
        },
      },
    },
    '/admin/calendar': {
      get: {
        summary: 'Returns periods and special closures; the initial ones until someone changes them',
        security: [{ session: [] }],
        responses: {
          '200': { description: 'The calendar settings', ...jsonContent(calendarSettings) },
          ...adminErrors,
        },
      },
      put: {
        summary: 'Replaces periods and special closures together; the single days are not changed',
        security: [{ session: [] }],
        requestBody: { required: true, ...jsonContent(calendarSettings) },
        responses: {
          '204': { description: 'Saved' },
          '400': errorResponse(
            'Invalid format, days without or with two periods, or incoherent opening hours; nothing is saved',
            'INVALID_REQUEST',
            'INVALID_PERIODS',
            'INVALID_OPENING_HOURS',
          ),
          '409': daysWithBookings,
          ...adminErrors,
          ...bodyErrors,
        },
      },
    },
    '/admin/calendar/days': {
      get: {
        summary: 'Returns every day of a month with the starts of its visits',
        security: [{ session: [] }],
        parameters: [
          { name: 'month', in: 'query', required: true, schema: { type: 'string', example: '2027-07' } },
        ],
        responses: {
          '200': {
            description: 'The days of the month; no slots means closed',
            ...jsonContent({ type: 'array', items: calendarDay }),
          },
          '400': errorResponse('Missing or invalid month', 'INVALID_REQUEST'),
          ...adminErrors,
        },
      },
    },
    '/admin/calendar/days/{day}': {
      put: {
        summary: 'Opens or closes one day; this choice wins over the rules',
        security: [{ session: [] }],
        parameters: [{ name: 'day', in: 'path', required: true, schema: { type: 'string', format: 'date' } }],
        requestBody: {
          required: true,
          ...jsonContent({ type: 'object', required: ['open'], properties: { open: { type: 'boolean' } } }),
        },
        responses: {
          '204': { description: 'Saved' },
          '400': errorResponse('The day does not exist, or open is not a boolean', 'INVALID_REQUEST'),
          '409': daysWithBookings,
          ...adminErrors,
          ...bodyErrors,
        },
      },
    },
    '/admin/guides': {
      get: {
        summary: 'Returns every guide, the active ones first, then by last name and first name',
        security: [{ session: [] }],
        responses: {
          '200': { description: 'The guides', ...jsonContent({ type: 'array', items: guide }) },
          ...adminErrors,
        },
      },
      post: {
        summary: 'Creates an active guide',
        security: [{ session: [] }],
        requestBody: { required: true, ...jsonContent(guideDetails) },
        responses: {
          '201': { description: 'Created' },
          '400': errorResponse('Missing or invalid data; nothing is saved', 'INVALID_REQUEST'),
          ...adminErrors,
          ...bodyErrors,
        },
      },
    },
    '/admin/guides/{id}': {
      put: {
        summary: 'Replaces the data of a guide; whether it is active does not change',
        security: [{ session: [] }],
        parameters: [guideId],
        requestBody: {
          required: true,
          ...jsonContent({
            allOf: [guideDetails, { type: 'object', properties: { reassignments: seenReassignments } }],
          }),
        },
        responses: {
          '204': { description: 'Saved; the confirmed visits have passed to their new guides' },
          '400': errorResponse('Invalid number or data; nothing is saved', 'INVALID_REQUEST'),
          '404': guideNotFound,
          '409': visitsOfTheGuide,
          ...adminErrors,
          ...bodyErrors,
        },
      },
    },
    '/admin/guides/{id}/active': {
      put: {
        summary: 'Deactivates a guide, or activates it again; its data stays',
        security: [{ session: [] }],
        parameters: [guideId],
        requestBody: {
          required: true,
          ...jsonContent({
            type: 'object',
            required: ['active'],
            properties: { active: { type: 'boolean' }, reassignments: seenReassignments },
          }),
        },
        responses: {
          '204': { description: 'Saved; the confirmed visits have passed to their new guides' },
          '400': errorResponse('Invalid number, active or reassignments', 'INVALID_REQUEST'),
          '404': guideNotFound,
          '409': visitsOfTheGuide,
          ...adminErrors,
          ...bodyErrors,
        },
      },
    },
    '/admin/prices-and-limits': {
      get: {
        summary: 'Returns prices and limits; the initial ones until someone changes them',
        security: [{ session: [] }],
        responses: {
          '200': { description: 'Prices and limits', ...jsonContent(pricesAndLimits) },
          ...adminErrors,
        },
      },
      put: {
        summary: 'Replaces prices and limits together',
        security: [{ session: [] }],
        requestBody: { required: true, ...jsonContent(pricesAndLimits) },
        responses: {
          '204': { description: 'Saved' },
          '400': errorResponse(
            'Invalid format, or a minimum higher than the maximum; nothing is saved',
            'INVALID_REQUEST',
            'INVALID_GROUP_LIMITS',
          ),
          ...adminErrors,
          ...bodyErrors,
        },
      },
    },
    '/admin/statistics': {
      get: {
        summary:
          'Returns the totals of the bookings not cancelled with the visit in the period, both days included: ' +
          'never who booked',
        security: [{ session: [] }],
        parameters: [periodDay('from', '2027-01-01'), periodDay('to', '2027-01-31')],
        responses: {
          '200': { description: 'The totals; all zeros without bookings', ...jsonContent(statistics) },
          '400': errorResponse(
            'A missing or invalid date, an end before the start, or a period longer than 5 years',
            'INVALID_REQUEST',
          ),
          ...adminErrors,
        },
      },
    },
  },
};
