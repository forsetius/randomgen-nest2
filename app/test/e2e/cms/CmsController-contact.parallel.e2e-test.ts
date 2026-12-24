import supertest from 'supertest';
import { getBaseUrl } from '../globalAppUrl.js';

const contact = {
  catcher: '',
  name: 'Anna',
  email: 'anna@example.test',
  title: 'Greetings',
  content: 'Hello from the contact form.',
};

describe('CmsController', () => {
  describe('POST /contact', () => {
    it('accepts a valid contact form payload', async () => {
      await supertest(getBaseUrl())
        .post('/contact')
        .send(contact)
        .expect(201)
        .expect({});
    });

    it('validates the contact form before checking for spam', async () => {
      const response = await supertest(getBaseUrl())
        .post('/contact')
        .send({ ...contact, name: '', email: 'anna@spam.example.test' })
        .expect(400);

      expect(response.body).toMatchObject({
        errorCode: 'INVALID_REQUEST_ARGUMENTS',
      });
    });

    it('rejects a valid contact form classified as spam', async () => {
      const response = await supertest(getBaseUrl())
        .post('/contact')
        .send({ ...contact, email: 'anna@spam.example.test' })
        .expect(403);

      expect(response.body).toMatchObject({
        message: 'Spam detected by Akismet',
      });
    });
  });
});
