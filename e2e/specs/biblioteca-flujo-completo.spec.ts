import { strict as assert } from 'node:assert';
import type { WebDriver } from 'selenium-webdriver';
import { createWebDriver } from '../helpers/webdriver.factory';
import { LibroCRUDPage } from '../pages/LibroCRUD.page';
import { MiembroCRUDPage } from '../pages/MiembroCRUD.page';
import { PrestamoCRUDPage } from '../pages/PrestamoCRUD.page';

/**
 * Flujo integrado: Libros → Miembros → Préstamo → Devolución
 */
describe('Flujo completo biblioteca (Selenium)', function () {
  this.timeout(180_000);

  let driver: WebDriver;
  const suffix = Date.now();

  before(async function () {
    this.timeout(150_000);
    driver = await createWebDriver();
  });

  after(async () => {
    if (driver) await driver.quit();
  });

  it('debe ejecutar el ciclo completo de la biblioteca', async () => {
    const libroPage = new LibroCRUDPage(driver);
    const miembroPage = new MiembroCRUDPage(driver);
    const prestamoPage = new PrestamoCRUDPage(driver);

    const titulo = `Flujo Completo ${suffix}`;
    const miembro = `Usuario Flujo ${suffix}`;
    const email = `flujo.${suffix}@test.com`;

    await libroPage.navigateToList();
    await libroPage.clickRegistrarNuevo();
    await libroPage.fillLibroForm({
      titulo,
      autor: 'Autor Flujo',
      isbn: `978${String(suffix).slice(-10)}`,
      cantidadTotal: 1,
    });
    await libroPage.submitForm();
    assert.equal(await libroPage.isBookVisibleInList(titulo), true);

    await miembroPage.navigateToList();
    await miembroPage.clickRegistrarNuevo();
    await miembroPage.fillMiembroForm({ nombre: miembro, email });
    await miembroPage.submitForm();
    assert.equal(await miembroPage.isMiembroInList(miembro), true);

    await prestamoPage.navigateToList();
    await prestamoPage.clickRegistrarPrestamo();
    await prestamoPage.fillPrestamoForm({
      libroOptionText: `${titulo} (1 disponibles)`,
      miembroOptionText: `${miembro} (${email})`,
    });
    await prestamoPage.submitForm();

    assert.equal(await prestamoPage.getEstadoPrestamo(titulo, miembro), 'activo');

    await prestamoPage.clickDevolver(titulo, miembro);
    assert.equal(await prestamoPage.getEstadoPrestamo(titulo, miembro), 'devuelto');
  });
});
