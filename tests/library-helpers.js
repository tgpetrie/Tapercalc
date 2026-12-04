export function libraryCard(page, name) {
  return page.locator('.library-entry').filter({ has: page.getByRole('button', { name }) });
}

export async function openLibraryCard(page, name) {
  const card = libraryCard(page, name);
  await card.getByRole('button', { name }).click();
  await card.getByRole('button', { name: /^Open / }).click();
}
