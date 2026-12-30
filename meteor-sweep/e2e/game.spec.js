import { expect, test } from '@playwright/test';

async function open(page) {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Online' })).toBeVisible();
}

test('solo input, safe scan, reload, impact, and restart on a narrow window', async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 590 });
  await open(page);
  await page.getByText('Online').click();
  await expect(page.getByText('Web browser')).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();
  await page.getByText('Hard', { exact: true }).click();
  await expect(page.locator('.tile')).toHaveCount(234);
  await expect(page.locator('.tools')).toBeInViewport({ ratio: 1 });
  await page.getByText('Easy', { exact: true }).click();
  await page.locator('.tile').first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.tile').nth(1)).toBeFocused();
  await page.locator('[data-cell=hidden]').first().press('f');
  await expect(page.locator('[data-cell=flag]')).toHaveCount(1);
  await page.locator('[data-cell=flag]').click({ button: 'right' });
  await page.getByRole('button', { name: /Scan/ }).click();
  await expect(page.locator('.scan')).toBeDisabled();
  const cells = page.locator('.tile');
  const snapshot = () => cells.evaluateAll(tiles => tiles.map(tile => tile.dataset.cell));
  const before = await snapshot();
  await page.reload();
  await expect(cells).toHaveCount(108);
  expect(await snapshot()).toEqual(before);
  const rock = await page.evaluate(() => JSON.parse(sessionStorage.getItem('sweep.session.1')).solo.rocks[0]);
  await cells.nth(rock).click();
  await expect(page.getByText('Meteor impact!')).toBeVisible();
  await page.getByText('Play again').click();
  await expect(page.locator('.scan')).toBeEnabled();
  await expect(page.locator('[data-cell=impact]')).toHaveCount(0);
});

test('two DDP clients share flags and a scan, without publishing solutions or accepting invalid moves', async ({ page, browser }) => {
  const peer = await browser.newPage();
  try {
    await Promise.all([open(page), open(peer)]);
    await page.getByText('Co-op').click();
    await page.getByText('Create room').click();
    await expect(page.locator('.room-info')).toContainText('Share code');
    const code = await page.locator('.coop').innerText();
    await peer.getByText('Co-op').click();
    await peer.getByLabel('Room code').fill(code.toLowerCase());
    await peer.getByText('Join room').click();
    await expect(peer.locator('.room-info')).toContainText(code);
    await page.locator('[data-cell=hidden]').first().click({ button: 'right' });
    await expect(peer.locator('[data-cell=flag]')).toHaveCount(1);
    const result = await peer.evaluate(async id => {
      const doc = Meteor.connection._stores.sweepRooms.getDoc(id);
      const apply = (revision, index) => Meteor.callAsync('sweep.move', id, revision, 'flag', index);
      const stale = await apply(0, 0);
      const error = await apply(doc.revision, -1).catch(e => e.error);
      return { secret: 'rocks' in doc, stale, error };
    }, code);
    expect(result).toEqual({ secret: false, stale: false, error: 'invalid-cell' });
    await peer.locator('.scan').click();
    await expect(page.locator('.scan')).toBeDisabled();
    await page.reload();
    await expect(page.locator('.room-info')).toContainText(code);
    await expect(page.locator('[data-cell=flag]')).toHaveCount(1);
    await peer.locator('.coop').click();
    await peer.getByText('Leave room').click();
    await expect(peer.locator('.scan')).toBeEnabled();
    await expect(peer.locator('[data-cell=flag]')).toHaveCount(0);
  } finally {
    await peer.close();
  }
});
