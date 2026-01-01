import { test, expect } from '@playwright/test';

test.describe('CatchYou E2E Flow', () => {
  
  test.beforeEach(async ({ page }) => {
    // Listen to console logs
    page.on('console', msg => console.log(`[Browser Console] ${msg.type()}: ${msg.text()}`));
    page.on('pageerror', err => console.log(`[Browser Error]: ${err.message}`));
    page.on('requestfailed', req => console.log(`[Request Failed]: ${req.url()} - ${req.failure()?.errorText}`));

    // Mock the /api/navigate endpoint
    await page.route('**/api/navigate', async route => {
      console.log('Intercepted /api/navigate request');
      const request = route.request();
      const postData = request.postDataJSON();
      
      if (postData.url.includes('test2.com')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: {
            'Access-Control-Allow-Origin': '*' // Ensure CORS doesn't block mock
          },
          body: JSON.stringify({
            success: true,
            data: {
              title: 'Page 2',
              url: 'http://test2.com',
              resources: [
                { id: '3', type: 'image', url: 'http://test2.com/img2.jpg', title: 'Img 2' }
              ]
            }
          })
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: {
            'Access-Control-Allow-Origin': '*'
          },
          body: JSON.stringify({
            success: true,
            data: {
              title: 'Page 1',
              url: 'http://test.com',
              resources: [
                { id: '1', type: 'image', url: 'http://test.com/img1.jpg', title: 'Img 1' },
                { id: '2', type: 'video', url: 'http://test.com/vid1.mp4', title: 'Vid 1' }
              ]
            }
          })
        });
      }
    });

    await page.goto('/');
  });

  test('should navigate, display resources, and filter tabs', async ({ page }) => {
    // 1. Initial State
    const input = page.getByPlaceholder(/Enter URL/i);
    await expect(input).toBeVisible();

    // 2. Enter URL and Navigate
    await input.fill('http://test.com');
    await page.getByRole('button', { name: /Go/i }).click();

    // Check if error appeared
    const errorMsg = page.locator('.text-red-600');
    if (await errorMsg.isVisible()) {
      console.log('Error message found:', await errorMsg.textContent());
    }

    // Wait for navigation to complete
    // Default tab is 'links', and we have no links in mock, so it should say "No links found"
    await expect(page.getByText('No links found matching your filter')).toBeVisible({ timeout: 10000 });

    // 3. Test Filters
    // Click Images Tab to see the image
    await page.getByText('Images').click();
    await expect(page.getByText('Img 1')).toBeVisible();
    await expect(page.getByText('Vid 1')).not.toBeVisible();

    // Click Videos Tab
    await page.getByText('Videos').click();
    await expect(page.getByText('Img 1')).not.toBeVisible();
    await expect(page.getByText('Vid 1')).toBeVisible();
  });

  test('should handle history navigation', async ({ page }) => {
    const input = page.getByPlaceholder(/Enter URL/i);
    
    // 1. Navigate to Page 1
    await input.fill('http://test.com');
    await page.getByRole('button', { name: /Go/i }).click();
    await expect(page.getByText('No links found matching your filter')).toBeVisible();

    // 2. Navigate to Page 2
    await input.fill('http://test2.com');
    await page.getByRole('button', { name: /Go/i }).click();
    // Page 2 also has no links
    await expect(page.getByText('No links found matching your filter')).toBeVisible();

    // 3. Check History in Sidebar
    const historyItem = page.getByRole('button', { name: /Page 1/i });
    await expect(historyItem).toBeVisible();

    // 4. Click History Item
    await historyItem.click();

    // 5. Verify Page 1 restored
    // Need to switch to Images tab to see Img 1
    await page.getByText('Images').click();
    await expect(page.getByText('Img 1')).toBeVisible();
    await expect(input).toHaveValue('http://test.com');
  });
});
