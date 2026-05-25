import {
  By,
  until,
  type WebDriver,
  type WebElement,
} from 'selenium-webdriver';

/**
 * Page Object Model para el flujo CRUD de libros en la app Angular.
 * Usa IDs del formulario reactivo y clases de la tabla del listado.
 */
export class LibroCRUDPage {
  private readonly listUrl: string;
  private readonly nuevoUrl: string;

  /** Tiempo máximo de espera para renderizado dinámico de Angular */
  private readonly timeoutMs = 15_000;

  constructor(
    private readonly driver: WebDriver,
    baseUrl = process.env.BASE_URL ?? 'http://localhost:4200',
  ) {
    this.listUrl = `${baseUrl}/libros`;
    this.nuevoUrl = `${baseUrl}/libros/nuevo`;
  }

  // ─── Localizadores ──────────────────────────────────────────────────────────

  private readonly locators = {
    pageTitle: By.css('h1.page-title'),
    btnRegistrarNuevo: By.css('[data-testid="btn-registrar-nuevo"]'),
    tablaLibros: By.css('table.data-table tbody'),
    filasLibros: By.css('table.data-table tbody tr'),
    mensajeCargandoLista: By.xpath("//*[contains(normalize-space(),'Cargando libros')]"),
    inputBusqueda: By.id('busqueda-libros'),
    inputTitulo: By.id('titulo'),
    inputAutor: By.id('autor'),
    inputIsbn: By.id('isbn'),
    inputCantidadTotal: By.id('cantidadTotal'),
    formularioLibro: By.css('form.libro-form'),
    btnSubmit: By.css('form.libro-form button[type="submit"]'),
    mensajeCargandoForm: By.xpath("//*[contains(normalize-space(),'Cargando formulario')]"),
    backLink: By.css('a.back-link'),
  };

  // ─── Navegación ───────────────────────────────────────────────────────────

  async navigateToList(): Promise<void> {
    await this.driver.get(this.listUrl);
    await this.waitForListPage();
  }

  async navigateToNewForm(): Promise<void> {
    await this.driver.get(this.nuevoUrl);
    await this.waitForFormReady();
  }

  async clickRegistrarNuevo(): Promise<void> {
    const link = await this.waitLocated(this.locators.btnRegistrarNuevo);
    await this.waitClickable(link);
    await link.click();
    await this.waitForFormReady();
  }

  // ─── Formulario reactivo ──────────────────────────────────────────────────

  async fillLibroForm(data: {
    titulo: string;
    autor: string;
    isbn?: string;
    cantidadTotal: number;
  }): Promise<void> {
    await this.waitForFormReady();

    const titulo = await this.waitLocated(this.locators.inputTitulo);
    await this.clearAndType(titulo, data.titulo);

    const autor = await this.waitLocated(this.locators.inputAutor);
    await this.clearAndType(autor, data.autor);

    if (data.isbn !== undefined) {
      const isbn = await this.waitLocated(this.locators.inputIsbn);
      await this.clearAndType(isbn, data.isbn);
    }

    const cantidad = await this.waitLocated(this.locators.inputCantidadTotal);
    await this.clearAndType(cantidad, String(data.cantidadTotal));
  }

  async submitForm(): Promise<void> {
    const submit = await this.waitLocated(this.locators.btnSubmit);
    await this.driver.wait(until.elementIsEnabled(submit), this.timeoutMs);
    await submit.click();
    await this.driver.wait(until.urlContains('/libros'), this.timeoutMs);
    await this.waitForListLoaded();
  }

  // ─── Tabla / acciones por fila ────────────────────────────────────────────

  async waitForBookInList(titulo: string): Promise<WebElement> {
    const row = await this.waitLocated(this.rowByTitle(titulo));
    await this.driver.wait(until.elementIsVisible(row), this.timeoutMs);
    return row;
  }

  async isBookVisibleInList(titulo: string): Promise<boolean> {
    await this.waitForListLoaded();
    const rows = await this.driver.findElements(this.rowByTitle(titulo));
    return rows.length > 0;
  }

  async getBookStatusLabel(titulo: string): Promise<string> {
    const row = await this.waitForBookInList(titulo);
    const badge = await row.findElement(By.css('td .badge'));
    return (await badge.getText()).trim();
  }

  async clickEditarByTitle(titulo: string): Promise<void> {
    const row = await this.waitForBookInList(titulo);
    const editar = await row.findElement(
      By.xpath(".//a[contains(@class,'btn--secondary') and normalize-space()='Editar']"),
    );
    await this.waitClickable(editar);
    await editar.click();
    await this.waitForFormReady();
    await this.driver.wait(
      until.elementLocated(this.locators.inputTitulo),
      this.timeoutMs,
    );
  }

  async clickEliminarByTitle(titulo: string): Promise<void> {
    const row = await this.waitForBookInList(titulo);
    const eliminar = await row.findElement(
      By.xpath(".//button[contains(@class,'btn--danger') and contains(normalize-space(),'Eliminar')]"),
    );
    await this.waitClickable(eliminar);
    await eliminar.click();
    await this.acceptBrowserConfirm();
    await this.waitForListLoaded();
  }

  async acceptBrowserConfirm(): Promise<void> {
    await this.driver.wait(until.alertIsPresent(), this.timeoutMs);
    const alert = await this.driver.switchTo().alert();
    await alert.accept();
  }

  async searchByText(texto: string): Promise<void> {
    const input = await this.waitLocated(this.locators.inputBusqueda);
    await this.clearAndType(input, texto);
    await this.driver.sleep(300);
  }

  // ─── Esperas explícitas (DOM dinámico Angular) ─────────────────────────────

  async waitForListPage(): Promise<void> {
    await this.driver.wait(async () => {
      const titles = await this.driver.findElements(this.locators.pageTitle);
      if (titles.length === 0) return false;
      const text = await titles[0].getText();
      return text.includes('Catálogo de libros');
    }, this.timeoutMs);

    await this.waitForListLoaded();
  }

  async waitForListLoaded(): Promise<void> {
    const loading = await this.driver.findElements(this.locators.mensajeCargandoLista);
    if (loading.length > 0) {
      await this.driver.wait(async () => {
        const still = await this.driver.findElements(this.locators.mensajeCargandoLista);
        return still.length === 0;
      }, this.timeoutMs);
    }

    await this.driver.wait(async () => {
      const table = await this.driver.findElements(this.locators.tablaLibros);
      const empty = await this.driver.findElements(
        By.xpath("//*[contains(@class,'state-message')]"),
      );
      return table.length > 0 || empty.length > 0;
    }, this.timeoutMs);
  }

  async waitForFormReady(): Promise<void> {
    await this.driver.wait(
      until.elementLocated(this.locators.formularioLibro),
      this.timeoutMs,
    );

    const loading = await this.driver.findElements(this.locators.mensajeCargandoForm);
    if (loading.length > 0) {
      await this.driver.wait(async () => {
        const still = await this.driver.findElements(this.locators.mensajeCargandoForm);
        return still.length === 0;
      }, this.timeoutMs);
    }

    await this.driver.wait(
      until.elementLocated(this.locators.inputTitulo),
      this.timeoutMs,
    );
    await this.driver.wait(
      until.elementIsVisible(await this.driver.findElement(this.locators.inputTitulo)),
      this.timeoutMs,
    );
  }

  // ─── Helpers privados ───────────────────────────────────────────────────────

  private rowByTitle(titulo: string): By {
    const xpath = `//table[contains(@class,'data-table')]//tbody/tr[td[contains(@class,'cell-title') and normalize-space()=${this.xpathLiteral(
      titulo,
    )}]]`;
    return By.xpath(xpath);
  }

  private xpathLiteral(value: string): string {
    if (!value.includes("'")) {
      return `'${value}'`;
    }
    if (!value.includes('"')) {
      return `"${value}"`;
    }
    const parts = value.split("'");
    return `concat('${parts.join("', \"'\", '")}')`;
  }

  private async waitLocated(locator: By): Promise<WebElement> {
    const element = await this.driver.wait(
      until.elementLocated(locator),
      this.timeoutMs,
    );
    return element;
  }

  private async waitClickable(element: WebElement): Promise<void> {
    await this.driver.wait(until.elementIsEnabled(element), this.timeoutMs);
    await this.driver.wait(until.elementIsVisible(element), this.timeoutMs);
  }

  private async clearAndType(element: WebElement, text: string): Promise<void> {
    await element.clear();
    await element.sendKeys(text);
  }
}
