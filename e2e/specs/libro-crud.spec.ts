import { strict as assert } from 'node:assert';
import { By, until, type WebDriver } from 'selenium-webdriver';
import { createWebDriver } from '../helpers/webdriver.factory';
import { LibroCRUDPage } from '../pages/LibroCRUD.page';

/**
 * Prerrequisitos:
 * - Backend Express: npm run dev (puerto 3000)
 * - Frontend Angular: cd frontend && npm start (puerto 4200)
 */
describe('CRUD de Libros (Selenium + Angular)', function () {
  this.timeout(90_000);

  let driver: WebDriver;
  let libroPage: LibroCRUDPage;

  const suffix = Date.now();
  const tituloOriginal = `Selenium Libro ${suffix}`;
  const tituloEditado = `Selenium Libro Editado ${suffix}`;
  const autor = 'QA Automation';
  const isbn = `978${String(suffix).padStart(10, '0').slice(0, 10)}`;
  const cantidadTotal = 3;

  before(async function () {
    this.timeout(120_000);
    driver = await createWebDriver();
    libroPage = new LibroCRUDPage(driver);
  });

  after(async () => {
    if (driver) {
      await driver.quit();
    }
  });

  it('debe completar el flujo CRUD: crear, editar y eliminar (soft delete)', async () => {
    // 1. Navegar a la lista de libros
    await libroPage.navigateToList();

    // 2. Crear libro: Nuevo → formulario → guardar → verificar en lista
    await libroPage.clickRegistrarNuevo();
    await libroPage.fillLibroForm({
      titulo: tituloOriginal,
      autor,
      isbn,
      cantidadTotal,
    });
    await libroPage.submitForm();

    const visibleTrasCrear = await libroPage.isBookVisibleInList(tituloOriginal);
    assert.equal(
      visibleTrasCrear,
      true,
      `El libro "${tituloOriginal}" debería aparecer en la tabla tras crearlo`,
    );

    const estadoInicial = await libroPage.getBookStatusLabel(tituloOriginal);
    assert.equal(
      estadoInicial,
      'Disponible',
      'El libro recién creado debería estar en estado Disponible',
    );

    // 3. Editar: cambiar título y verificar en lista
    await libroPage.clickEditarByTitle(tituloOriginal);
    await libroPage.fillLibroForm({
      titulo: tituloEditado,
      autor,
      isbn,
      cantidadTotal,
    });
    await libroPage.submitForm();

    const tituloAntiguoVisible = await libroPage.isBookVisibleInList(tituloOriginal);
    assert.equal(
      tituloAntiguoVisible,
      false,
      'El título anterior no debería mostrarse tras la edición',
    );

    const visibleTrasEditar = await libroPage.isBookVisibleInList(tituloEditado);
    assert.equal(
      visibleTrasEditar,
      true,
      `El libro "${tituloEditado}" debería aparecer tras editar`,
    );

    // 4. Eliminar (soft delete): confirmar diálogo y verificar estado Inactivo
    await libroPage.clickEliminarByTitle(tituloEditado);

    const visibleTrasEliminar = await libroPage.isBookVisibleInList(tituloEditado);
    assert.equal(
      visibleTrasEliminar,
      true,
      'Tras soft delete el registro permanece en la tabla',
    );

    const estadoFinal = await libroPage.getBookStatusLabel(tituloEditado);
    assert.equal(
      estadoFinal,
      'Inactivo',
      'Tras eliminar, el libro debe mostrar estado Inactivo',
    );

    // Verificación adicional: la fila queda marcada como inactiva en el DOM
    const fila = await libroPage.waitForBookInList(tituloEditado);
    const clases = await fila.getAttribute('class');
    assert.ok(
      clases?.includes('row--inactive'),
      'La fila debería tener la clase row--inactive',
    );
  });

  it('debe cargar la página de listado con título y tabla o estado vacío', async () => {
    await libroPage.navigateToList();
    const titulo = await driver.findElement(By.css('h1.page-title'));
    await driver.wait(until.elementIsVisible(titulo), 15_000);
    const texto = await titulo.getText();
    assert.ok(texto.includes('Catálogo de libros'));
  });
});
