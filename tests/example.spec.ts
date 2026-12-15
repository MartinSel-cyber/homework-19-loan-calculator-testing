import { test, expect, type Locator } from '@playwright/test';

const URL = 'https://loan-decision.tl-academy.ee/small-loan'

test('app has deafult state', async ({ page }) => {
  await page.goto(URL);

  // Expect a title "to contain" a substring.
  await expect(page.getByTestId('id-small-loan-calculator-field-calculate')).toBeEnabled();
  await expect(page.getByTestId('id-small-loan-calculator-field-apply')).toBeDisabled();

  await page.getByTestId('id-image-element-button-image-1').scrollIntoViewIfNeeded();
  await page.getByTestId('id-image-element-button-image-1').click();

  await expect(page.getByTestId('id-small-loan-calculator-field-calculate')).toBeInViewport();

  //id-small-loan-calculator-field-apply
});

test('calculate > apply button enabled > request happened', async ({ page }) => {
  await page.goto(URL);

  const requestPromise = page.waitForRequest('**/api/loan-calc?amount=500&period=12')

  // Expect a title "to contain" a substring.
  await page.getByTestId('id-small-loan-calculator-field-calculate').click();
  await requestPromise;

  await expect(page.getByTestId('id-small-loan-calculator-field-apply')).toBeEnabled();

  await page.getByTestId('id-small-loan-calculator-field-amount').fill('500');

  const requestOneKPromise = page.waitForRequest('**/api/loan-calc?amount=500&period=12')
  await page.getByTestId('id-small-loan-calculator-field-calculate').click();
  await requestOneKPromise;
  //id-small-loan-calculator-field-apply
});


test('login page has deafult state', async ({ page }) => {
  await page.goto(URL);

  // Expect a title "to contain" a substring.
  await page.getByTestId('id-small-loan-calculator-field-calculate').click();
  await page.getByTestId('id-small-loan-calculator-field-apply').click();

  await expect(page.getByTestId('login-popup-username-input')).toBeVisible();
  await expect(page.getByTestId('login-popup-password-input')).toBeVisible();
  await expect(page.getByTestId('login-popup-continue-button')).toBeVisible();

  await page.getByTestId('login-popup-tab-smart-id').click();
  await expect(page.getByTestId('login-popup-personal-code-input')).toBeVisible();
  await expect(page.getByTestId('login-popup-continue-button')).toBeVisible();
//login-popup-tab-password
  //login-popup-tab-smart-id
//login-popup-continue-button
  //login-popup-username-input
//login-popup-password-input
  //id-small-loan-calculator-field-apply

});




test('default state > calculate with mocked backend > monthly payment shown', async ({ page }) => {
  // mock backend response before navigation
  await page.route('**/api/loan-calc?amount=500&period=12', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ paymentAmountMonthly: 34.56 }),
    })
  })

  await page.goto(URL);

  await page.getByTestId('id-small-loan-calculator-field-calculate').click();

  // mocked value is displayed
  await expect(page.getByTestId('ib-small-loan-calculator-field-monthlyPayment')).toContainText('34.56')
});



test('default state > change amount to 1000 >calculate with mocked backend > monthly payment shown', async ({ page }) => {
  // mock backend response before navigation
  await page.route('**/api/loan-calc?amount=500&period=12', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ paymentAmountMonthly: 34.56 }),
    })
  })


  await page.route('**/api/loan-calc?amount=1000&period=12', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ paymentAmountMonthly: 65.78 }),
    })
  })

  await page.goto(URL);

  await page.getByTestId('id-small-loan-calculator-field-calculate').click();
  await expect(page.getByTestId('ib-small-loan-calculator-field-monthlyPayment')).toContainText('34.56')


  await page.getByTestId('id-small-loan-calculator-field-amount').fill('1000');
  await page.getByTestId('id-small-loan-calculator-field-calculate').click();
  await expect(page.getByTestId('ib-small-loan-calculator-field-monthlyPayment')).toContainText('65.78')
});


test('calculate failed with invalid amount and mocked backend>error is visible', async ({ page }) => {
  // mock backend response before navigation
  await page.route('**/api/loan-calc?amount=499&period=12', async (route) => {
    await route.fulfill({
      status: 400,
      contentType: 'application/json',
      //body: JSON.stringify({ paymentAmountMonthly: 34.56 }),
    })
  })

  await page.goto(URL);
  await page.getByTestId('id-small-loan-calculator-field-amount').fill('499');
  await page.getByTestId('id-small-loan-calculator-field-calculate').click();

  // mocked value is displayed
  await expect(page.getByTestId('id-small-loan-calculator-field-error')).toBeVisible();
});

test('move amount slider to the middle > amount greater than default', async ({ page }) => {
  await page.goto(URL);

  const amountInput: Locator = page.getByTestId('id-small-loan-calculator-field-amount')
  const amountSlider: Locator = page.getByTestId('id-small-loan-calculator-field-amount-slider')

  // default state
  const defaultAmount: string = await amountInput.inputValue()
  expect(defaultAmount).toEqual('500')

  // slider dimensions
  const box = await amountSlider.boundingBox()
  // box may be null
  if (!box) throw new Error('Amount slider is not visible')

  // let's click in the middle of the slider
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)

  // amount should increase compared to default
  const newAmount: number = Number(await amountInput.inputValue())
  expect(newAmount).toBeGreaterThan(Number(defaultAmount))
});
