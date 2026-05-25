import { By, until } from 'selenium-webdriver';
import { BasePage } from './BasePage';

export class MiembroCRUDPage extends BasePage {
  private readonly listUrl = `${this.baseUrl}/miembros`;
  private readonly nuevoUrl = `${this.baseUrl}/miembros/nuevo`;

  private readonly locators = {
    pageTitle: By.css('h1.page-title'),
    btnRegistrar: By.css('[data-testid="btn-registrar-miembro"]'),
    inputNombre: By.id('nombre'),
    inputEmail: By.id('email'),
    inputTelefono: By.id('telefono'),
    form: By.css('form.crud-form'),
    btnSubmit: By.css('form.crud-form button[type="submit"]'),
    cargandoLista: By.xpath("//*[contains(normalize-space(),'Cargando miembros')]"),
    cargandoForm: By.xpath("//*[contains(normalize-space(),'Cargando formulario')]"),
  };

  async navigateToList(): Promise<void> {
    await this.driver.get(this.listUrl);
    await this.waitForListPage();
  }

  async clickRegistrarNuevo(): Promise<void> {
    const link = await this.waitLocated(this.locators.btnRegistrar);
    await this.waitClickable(link);
    await link.click();
    await this.waitForFormReady();
  }

  async fillMiembroForm(data: {
    nombre: string;
    email: string;
    telefono?: string;
  }): Promise<void> {
    await this.waitForFormReady();
    await this.clearAndType(await this.waitLocated(this.locators.inputNombre), data.nombre);
    await this.clearAndType(await this.waitLocated(this.locators.inputEmail), data.email);
    if (data.telefono) {
      await this.clearAndType(await this.waitLocated(this.locators.inputTelefono), data.telefono);
    }
  }

  async submitForm(): Promise<void> {
    const submit = await this.waitLocated(this.locators.btnSubmit);
    await this.driver.wait(until.elementIsEnabled(submit), this.timeoutMs);
    await submit.click();
    await this.driver.wait(until.urlContains('/miembros'), this.timeoutMs);
    await this.waitForListLoaded();
  }

  async isMiembroInList(nombre: string): Promise<boolean> {
    await this.waitForListLoaded();
    const rows = await this.driver.findElements(this.rowByNombre(nombre));
    return rows.length > 0;
  }

  async getMiembroStatus(nombre: string): Promise<string> {
    const row = await this.waitLocated(this.rowByNombre(nombre));
    const badge = await row.findElement(By.css('td .badge'));
    return (await badge.getText()).trim();
  }

  async clickEditarByNombre(nombre: string): Promise<void> {
    const row = await this.waitLocated(this.rowByNombre(nombre));
    const editar = await row.findElement(
      By.xpath(".//a[contains(@class,'btn--secondary') and normalize-space()='Editar']"),
    );
    await this.waitClickable(editar);
    await editar.click();
    await this.waitForFormReady();
  }

  async clickDesactivarByNombre(nombre: string): Promise<void> {
    const row = await this.waitLocated(this.rowByNombre(nombre));
    const btn = await row.findElement(By.css('[data-testid="btn-desactivar-miembro"]'));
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
      return text.includes('Miembros');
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
      const table = await this.driver.findElements(By.css('table.data-table tbody'));
      const empty = await this.driver.findElements(By.css('.state-message'));
      return table.length > 0 || empty.length > 0;
    }, this.timeoutMs);
  }

  private async waitForFormReady(): Promise<void> {
    await this.driver.wait(until.elementLocated(this.locators.form), this.timeoutMs);
    const loading = await this.driver.findElements(this.locators.cargandoForm);
    if (loading.length > 0) {
      await this.driver.wait(async () => {
        return (await this.driver.findElements(this.locators.cargandoForm)).length === 0;
      }, this.timeoutMs);
    }
    await this.waitLocated(this.locators.inputNombre);
  }

  private rowByNombre(nombre: string): By {
    return By.xpath(
      `//table[contains(@class,'data-table')]//tbody/tr[@data-miembro-nombre=${this.xpathLiteral(nombre)}]`,
    );
  }
}
