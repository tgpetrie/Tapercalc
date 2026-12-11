// Library entries are found by their accessible name, not by class names,
// so these helpers keep working when the index layout changes.

export function libraryCard(page, name) {
  return page.getByRole('listitem').filter({ has: page.getByRole('button', { name }) });
}

// Opens an entry whether its row opens in one tap or first expands a preview
// (a button with aria-controls) that holds an "Open …" button.
export async function openLibraryCard(page, name) {
  const entry = page.getByRole('button', { name }).first();
  const preview = await entry.getAttribute('aria-controls');
  await entry.click();
  if (preview) await page.locator(`[id="${preview}"]`).getByRole('button', { name: /^Open / }).click();
}
