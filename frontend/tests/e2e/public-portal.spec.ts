import { expect, test } from '@playwright/test';

test.describe('Portal Público — Navegación, Formularios, Responsividad y Accesibilidad', () => {
  test('navega entre Inicio, Formulario de denuncia y Seguimiento con estructura semántica', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('footer')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Canal seguro de denuncias',
    );
    await expect(page.getByText('Pendiente de validación institucional')).toBeVisible();

    await page.getByRole('link', { name: 'Registrar una denuncia' }).click();
    await expect(page).toHaveURL(/\/denunciar$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Registrar denuncia confidencial',
    );

    const nav = page.getByRole('navigation', { name: 'Navegación principal' });
    await nav.getByRole('link', { name: 'Consultar seguimiento' }).click();
    await expect(page).toHaveURL(/\/seguimiento$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Consultar estado y canal de seguimiento',
    );

    await page.getByRole('link', { name: 'Inicio' }).first().click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('valida campos obligatorios y muestra vista previa al enviar denuncia ficticia', async ({
    page,
  }) => {
    await page.goto('/denunciar');

    await page.getByRole('button', { name: /Enviar denuncia/i }).click();

    const alerts = page.getByRole('alert');
    await expect(alerts).toHaveCount(3);

    await page.getByLabel(/Tipo de situación/i).selectOption('acoso-escolar');
    await page
      .getByLabel(/Relato de lo sucedido/i)
      .fill('Descripción ficticia de prueba para validar el formulario de denuncia anónima.');
    await page
      .getByLabel(/Comprendo cómo se utilizará la información/i)
      .check();

    await page.getByRole('button', { name: /Enviar denuncia/i }).click();

    await expect(
      page.getByText(/Vista previa de envío validada/i),
    ).toBeVisible();
  });

  test('valida seguimiento, alterna visibilidad de credencial y no expone datos sin backend', async ({
    page,
  }) => {
    await page.goto('/seguimiento');

    await page.getByRole('button', { name: /Consultar estado/i }).click();
    await expect(page.getByRole('alert')).toHaveCount(2);

    const secretInput = page.getByLabel(/Credencial privada/i);
    await expect(secretInput).toHaveAttribute('type', 'password');

    await page.getByRole('button', { name: 'Mostrar credencial' }).click();
    await expect(secretInput).toHaveAttribute('type', 'text');

    await page.getByLabel(/Código de denuncia/i).fill('DEN-2026-TEST01');
    await secretInput.fill('AAAA-BBBB-CCCC-DDDD');
    await page.getByRole('button', { name: /Consultar estado/i }).click();

    await expect(
      page.getByText(/Validación de credenciales pendiente de conexión con el backend/i),
    ).toBeVisible();
  });

  test('mantiene diseño responsivo en móvil sin desbordamiento horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);

    const menuBtn = page.getByRole('button', { name: 'Abrir menú de navegación' });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();

    const nav = page.getByRole('navigation', { name: 'Navegación principal' });
    await nav.getByRole('link', { name: 'Registrar denuncia' }).click();
    await expect(page).toHaveURL(/\/denunciar$/);
  });
});
