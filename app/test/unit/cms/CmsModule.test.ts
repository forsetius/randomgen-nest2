import { shouldRegisterCmsAdmin } from '../../../src/cms/CmsModule.js';
import { Env } from '../../../src/shared/types/Env.js';

describe('shouldRegisterCmsAdmin', () => {
  test.each([Env.STAGE, Env.PROD])(
    'does not register the CMS admin in %s',
    (environment) => {
      expect(shouldRegisterCmsAdmin(environment)).toBe(false);
    },
  );

  test.each([Env.DEV, Env.TEST, undefined])(
    'registers the CMS admin in local environment %s',
    (environment) => {
      expect(shouldRegisterCmsAdmin(environment)).toBe(true);
    },
  );
});
