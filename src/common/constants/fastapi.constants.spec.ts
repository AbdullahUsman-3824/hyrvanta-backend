import {
  FASTAPI_INTERNAL_API_KEY_HEADER,
  fastApiDefaultHeaders,
} from './fastapi.constants';

jest.mock('../helpers/env', () => ({
  requireEnvUrl: () => 'http://ai.local',
}));

describe('fastApiDefaultHeaders', () => {
  it('sends the shared key to the AI service when configured', () => {
    expect(fastApiDefaultHeaders(' secret-key ')).toEqual({
      [FASTAPI_INTERNAL_API_KEY_HEADER]: 'secret-key',
    });
  });

  it('sends no auth header when the key is not configured', () => {
    expect(fastApiDefaultHeaders(undefined)).toEqual({});
    expect(fastApiDefaultHeaders('  ')).toEqual({});
  });
});
