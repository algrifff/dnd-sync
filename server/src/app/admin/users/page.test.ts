import { afterAll, beforeAll, describe, expect, it, mock } from 'bun:test';
import { setupTestDb, teardownTestDb } from '@/lib/test-utils';

// The `%41` would turn into `A` if the cookie were decoded a second time.
const ADMIN_TOKEN = 'admin%41token-for-users-page-test-0123456789';

class RedirectSignal extends Error {
  constructor(readonly to: string) {
    super(to);
  }
}

// The value as Next's cookies() hands it over: already URI-decoded.
let saCookie: string | undefined;

mock.module('next/headers', () => ({
  cookies: async () => {
    const all = saCookie === undefined ? [] : [{ name: '__sa', value: saCookie }];
    return { get: (name: string) => all.find((c) => c.name === name), getAll: () => all };
  },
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

  it('renders for the real admin token, even one containing %', async () => {
    saCookie = ADMIN_TOKEN;

    expect(await AdminUsersPage()).toBeTruthy();
  });
});
