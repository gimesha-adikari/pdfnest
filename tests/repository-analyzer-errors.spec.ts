import { test, expect, type Page } from '@playwright/test';
import JSZip from 'jszip';

// Zips are built here, in memory; nothing is read from disk or from any repository.
async function zipBuffer(build: (zip: JSZip) => void): Promise<Buffer> {
    const zip = new JSZip();
    build(zip);
    return zip.generateAsync({ type: 'nodebuffer', platform: 'UNIX' });
}

async function uploadZip(page: Page, name: string, buffer: Buffer) {
    await page.goto('/repository-analyzer');
    await page.getByRole('button', { name: 'ZIP Archive' }).click();
    await page.locator('input[type=file]').first().setInputFiles({ name, mimeType: 'application/zip', buffer });
    await page.getByRole('button', { name: 'Continue to Scoping' }).click();
}

test.describe('Repository Analyzer: inline errors and empty state', () => {
    test('a ZIP with a symbolic link shows an inline alert, not a native dialog', async ({ page }) => {
        let nativeDialog = false;
        page.on('dialog', async (dialog) => { nativeDialog = true; await dialog.dismiss(); });

        const buffer = await zipBuffer((zip) => {
            zip.file('proj/main.py', 'print(1)\n');
            zip.file('proj/link', '/etc/passwd', { unixPermissions: 0o120777 });
        });
        await uploadZip(page, 'symlink.zip', buffer);

        const alert = page.getByTestId('analyzer-inline-error');
        await expect(alert).toBeVisible();
        await expect(alert).toHaveAttribute('role', 'alert');
        await expect(alert).toHaveAttribute('data-error-code', 'SYMLINK_NOT_PERMITTED');
        await expect(alert).toContainText("symbolic links, which aren't permitted");
        await expect(alert).toBeFocused();
        expect(nativeDialog).toBe(false);

        await alert.getByRole('button', { name: 'Dismiss' }).click();
        await expect(alert).toHaveCount(0);
    });

    test('a path-traversal ZIP is refused with its own message', async ({ page }) => {
        const buffer = await zipBuffer((zip) => {
            zip.file('proj/main.py', 'print(1)\n');
            zip.file('../../evil.txt', 'x');
        });
        await uploadZip(page, 'traversal.zip', buffer);
        const alert = page.getByTestId('analyzer-inline-error');
        await expect(alert).toBeVisible();
        await expect(alert).toHaveAttribute('data-error-code', 'UNSAFE_PATH');
        await expect(alert).toContainText('unsafe file path');
    });

    test('a binary-only ZIP shows the empty state instead of "Analysis Complete"', async ({ page }) => {
        const buffer = await zipBuffer((zip) => {
            zip.file('a.bin', Buffer.from(Array.from({ length: 2048 }, (_, i) => (i * 7) % 256)));
            zip.file('img/b.png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]));
        });
        await uploadZip(page, 'binary-only.zip', buffer);
        await page.waitForURL('**/workspace');
        await page.getByRole('button', { name: 'Start Full Analysis' }).click();
        await page.waitForURL('**/download', { timeout: 30_000 });

        const empty = page.getByTestId('analyzer-empty-state');
        await expect(empty).toBeVisible();
        await expect(empty).toContainText('No analyzable source files were found.');
        await expect(page.getByText('Analysis Complete')).toHaveCount(0);
        // Title is the ZIP name, never a UUID or storage key.
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('binary-only');
        await expect(page.locator('body')).not.toContainText('repository_analyzer/');
    });
});
