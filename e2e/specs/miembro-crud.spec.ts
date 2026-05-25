import { strict as assert } from 'node:assert';
import type { WebDriver } from 'selenium-webdriver';
import { createWebDriver } from '../helpers/webdriver.factory';
import { MiembroCRUDPage } from '../pages/MiembroCRUD.page';

describe('CRUD de Miembros (Selenium)', function () {
  this.timeout(90_000);

  let driver: WebDriver;
  let miembroPage: MiembroCRUDPage;

  const suffix = Date.now();
  const nombre = `Selenium Miembro ${suffix}`;
  const nombreEditado = `Selenium Miembro Editado ${suffix}`;
  const email = `selenium.${suffix}@test.com`;
  const emailEditado = `selenium.editado.${suffix}@test.com`;

  before(async function () {
    this.timeout(120_000);
    driver = await createWebDriver();
    miembroPage = new MiembroCRUDPage(driver);
  });

  after(async () => {
    if (driver) await driver.quit();
  });

  it('debe crear, editar y desactivar un miembro', async () => {
    await miembroPage.navigateToList();
    await miembroPage.clickRegistrarNuevo();
    await miembroPage.fillMiembroForm({ nombre, email, telefono: '600000000' });
    await miembroPage.submitForm();

    assert.equal(await miembroPage.isMiembroInList(nombre), true);
    assert.equal(await miembroPage.getMiembroStatus(nombre), 'Activo');

    await miembroPage.clickEditarByNombre(nombre);
    await miembroPage.fillMiembroForm({
      nombre: nombreEditado,
      email: emailEditado,
      telefono: '611111111',
    });
    await miembroPage.submitForm();

    assert.equal(await miembroPage.isMiembroInList(nombre), false);
    assert.equal(await miembroPage.isMiembroInList(nombreEditado), true);

    await miembroPage.clickDesactivarByNombre(nombreEditado);
    assert.equal(await miembroPage.getMiembroStatus(nombreEditado), 'Inactivo');
  });
});
