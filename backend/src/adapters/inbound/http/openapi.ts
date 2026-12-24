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
            ...jsonContent({
              type: 'array',
              items: {
                type: 'object',
                required: ['day', 'slots'],
                properties: { day: { type: 'string', format: 'date' }, slots: { type: 'array', items: time } },
              },
            }),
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
          ...adminErrors,
          ...bodyErrors,
        },
      },
    },
  },
};
