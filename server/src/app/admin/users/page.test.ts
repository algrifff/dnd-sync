import { afterAll, beforeAll, describe, expect, it, mock } from 'bun:test';
import { setupTestDb, teardownTestDb } from '@/lib/test-utils';

const ADMIN_TOKEN = 'admin-token-for-users-page-test-0123456789';

class RedirectSignal extends Error {
  constructor(readonly to: string) {
    super(to);
  }
}

let saCookie: string | undefined;

mock.module('next/headers', () => ({
  cookies: async () => ({
    getAll: () => (saCookie === undefined ? [] : [{ name: '__sa', value: saCookie }]),
  }),
}));
mock.module('next/navigation', () => ({
  redirect: (to: string) => {
    throw new RedirectSignal(to);
  },
}));

const { default: AdminUsersPage } = await import('./page');

beforeAll(() => {
  process.env.ADMIN_TOKEN = ADMIN_TOKEN;
  setupTestDb();
});
afterAll(() => {
  delete process.env.ADMIN_TOKEN;
  teardownTestDb();
});

describe('/admin/users', () => {
  it('redirects a forged __sa cookie to the admin login instead of listing users', async () => {
    saCookie = 'x';

    const rendered = AdminUsersPage();

    await expect(rendered).rejects.toBeInstanceOf(RedirectSignal);
    await expect(rendered).rejects.toMatchObject({ to: '/admin/login' });
  });

  it('redirects when there is no __sa cookie at all', async () => {
    saCookie = undefined;

    await expect(AdminUsersPage()).rejects.toMatchObject({ to: '/admin/login' });
  });

  it('renders for the real admin token', async () => {
    saCookie = encodeURIComponent(ADMIN_TOKEN);

    expect(await AdminUsersPage()).toBeTruthy();
  });
});
