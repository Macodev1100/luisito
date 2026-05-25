import { By, until } from 'selenium-webdriver';
import { Select } from 'selenium-webdriver/lib/select';
import { BasePage } from './BasePage';

export class PrestamoCRUDPage extends BasePage {
  private readonly listUrl = `${this.baseUrl}/prestamos`;
  private readonly nuevoUrl = `${this.baseUrl}/prestamos/nuevo`;

  private readonly locators = {
    pageTitle: By.css('h1.page-title'),
    btnRegistrar: By.css('[data-testid="btn-registrar-prestamo"]'),
    selectLibro: By.id('libroId'),
    selectMiembro: By.id('miembroId'),
    inputDias: By.id('diasPrestamo'),
    btnGuardar: By.css('[data-testid="btn-guardar-prestamo"]'),
    tabla: By.css('[data-testid="tabla-prestamos"]'),
    cargandoLista: By.xpath("//*[contains(normalize-space(),'Cargando préstamos')]"),
    cargandoForm: By.xpath("//*[contains(normalize-space(),'Cargando opciones')]"),
  };

  async navigateToList(): Promise<void> {
    await this.driver.get(this.listUrl);
    await this.waitForListPage();
  }

  async clickRegistrarPrestamo(): Promise<void> {
    const link = await this.waitLocated(this.locators.btnRegistrar);
    await this.waitClickable(link);
    await link.click();
    await this.waitForFormReady();
  }

  async fillPrestamoForm(data: {
    libroOptionText: string;
    miembroOptionText: string;
    diasPrestamo?: number;
  }): Promise<void> {
    await this.waitForFormReady();

    const libroSelect = new Select(await this.waitLocated(this.locators.selectLibro));
    await libroSelect.selectByVisibleText(data.libroOptionText);

    const miembroSelect = new Select(await this.waitLocated(this.locators.selectMiembro));
    await miembroSelect.selectByVisibleText(data.miembroOptionText);

    if (data.diasPrestamo !== undefined) {
      const dias = await this.waitLocated(this.locators.inputDias);
      await this.clearAndType(dias, String(data.diasPrestamo));
    }
  }

  async submitForm(): Promise<void> {
    const btn = await this.waitLocated(this.locators.btnGuardar);
    await this.driver.wait(until.elementIsEnabled(btn), this.timeoutMs);
    await btn.click();
    await this.driver.wait(until.urlContains('/prestamos'), this.timeoutMs);
    await this.waitForListLoaded();
  }

  async getEstadoPrestamo(libroTitulo: string, miembroNombre: string): Promise<string> {
    await this.waitForListLoaded();
    const row = await this.driver.wait(
      async () => {
        const rows = await this.driver.findElements(
          this.rowByLibroYMiembro(libroTitulo, miembroNombre),
        );
        return rows.length > 0 ? rows[0] : null;
      },
      this.timeoutMs,
    );
    if (!row) return '';
    const badge = await row.findElement(By.css('[data-estado]'));
    return (await badge.getAttribute('data-estado')) ?? '';
  }

  async clickDevolver(libroTitulo: string, miembroNombre: string): Promise<void> {
    const row = await this.waitLocated(this.rowByLibroYMiembro(libroTitulo, miembroNombre));
    const btn = await row.findElement(By.css('[data-testid="btn-devolver-prestamo"]'));
    await this.waitClickable(btn);
    await btn.click();
    await this.acceptBrowserConfirm();
    await this.waitForListLoaded();
  }

  async waitForListPage(): Promise<void> {
    await this.driver.wait(async () => {
      const titles = await this.driver.findElements(this.locators.pageTitle);
      if (titles.length === 0) return false;
      const text = await titles[0].getText();
      return text.includes('Préstamos');
    }, this.timeoutMs);
    await this.waitForListLoaded();
  }

  private async waitForListLoaded(): Promise<void> {
    const loading = await this.driver.findElements(this.locators.cargandoLista);
    if (loading.length > 0) {
      await this.driver.wait(async () => {
        return (await this.driver.findElements(this.locators.cargandoLista)).length === 0;
      }, this.timeoutMs);
    }
    await this.driver.wait(async () => {
      const table = await this.driver.findElements(this.locators.tabla);
      const empty = await this.driver.findElements(By.css('.state-message'));
      return table.length > 0 || empty.length > 0;
    }, this.timeoutMs);
  }

  private async waitForFormReady(): Promise<void> {
    await this.driver.wait(until.elementLocated(this.locators.selectLibro), this.timeoutMs);
    const loading = await this.driver.findElements(this.locators.cargandoForm);
    if (loading.length > 0) {
      await this.driver.wait(async () => {
        return (await this.driver.findElements(this.locators.cargandoForm)).length === 0;
      }, this.timeoutMs);
    }
  }

  private rowByLibroYMiembro(libro: string, miembro: string): By {
    return By.xpath(
      `//table[@data-testid='tabla-prestamos']//tbody/tr[@data-prestamo-libro=${this.xpathLiteral(libro)} and @data-prestamo-miembro=${this.xpathLiteral(miembro)}]`,
    );
  }
}
