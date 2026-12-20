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

export const openApiDocument = {
  openapi: '3.0.3',
  info: { title: 'Museum guided tours API', version: '1.0.0' },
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
  },
};
