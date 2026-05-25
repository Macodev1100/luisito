import { strict as assert } from 'node:assert';
import type { WebDriver } from 'selenium-webdriver';
import { createWebDriver } from '../helpers/webdriver.factory';
import { LibroCRUDPage } from '../pages/LibroCRUD.page';
import { MiembroCRUDPage } from '../pages/MiembroCRUD.page';
import { PrestamoCRUDPage } from '../pages/PrestamoCRUD.page';

describe('Préstamos y devoluciones (Selenium)', function () {
  this.timeout(120_000);

  let driver: WebDriver;
  let libroPage: LibroCRUDPage;
  let miembroPage: MiembroCRUDPage;
  let prestamoPage: PrestamoCRUDPage;

  const suffix = Date.now();
  const tituloLibro = `Selenium Prestamo Libro ${suffix}`;
  const nombreMiembro = `Selenium Prestamo Miembro ${suffix}`;
  const autor = 'QA Test';
  const isbn = `979${String(suffix).padStart(10, '0').slice(0, 10)}`;
  const email = `prestamo.${suffix}@test.com`;

  before(async function () {
    this.timeout(150_000);
    driver = await createWebDriver();
    libroPage = new LibroCRUDPage(driver);
    miembroPage = new MiembroCRUDPage(driver);
    prestamoPage = new PrestamoCRUDPage(driver);
  });

  after(async () => {
    if (driver) await driver.quit();
  });

  it('debe registrar un préstamo y luego devolverlo', async () => {
    // Prerrequisitos: libro y miembro activos
    await libroPage.navigateToList();
    await libroPage.clickRegistrarNuevo();
    await libroPage.fillLibroForm({
      titulo: tituloLibro,
      autor,
      isbn,
      cantidadTotal: 2,
    });
    await libroPage.submitForm();

    await miembroPage.navigateToList();
    await miembroPage.clickRegistrarNuevo();
    await miembroPage.fillMiembroForm({ nombre: nombreMiembro, email });
    await miembroPage.submitForm();

    // Registrar préstamo
    await prestamoPage.navigateToList();
    await prestamoPage.clickRegistrarPrestamo();
    await prestamoPage.fillPrestamoForm({
      libroOptionText: `${tituloLibro} (2 disponibles)`,
      miembroOptionText: `${nombreMiembro} (${email})`,
      diasPrestamo: 7,
    });
    await prestamoPage.submitForm();

    let estado = await prestamoPage.getEstadoPrestamo(tituloLibro, nombreMiembro);
    assert.equal(estado, 'activo', 'El préstamo debería quedar activo');

    // Devolución
    await prestamoPage.clickDevolver(tituloLibro, nombreMiembro);
    estado = await prestamoPage.getEstadoPrestamo(tituloLibro, nombreMiembro);
    assert.equal(estado, 'devuelto', 'Tras devolver, el estado debe ser devuelto');
  });
});
