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

const errorResponse = (description: string, code: string) => ({
  description,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        required: ['code'],
        properties: { code: { type: 'string', enum: [code] } },
      },
    },
  },
});

const internalError = errorResponse('Internal error', 'INTERNAL_ERROR');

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
  },
};
