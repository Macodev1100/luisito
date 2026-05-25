import { By, until, type WebDriver, type WebElement } from 'selenium-webdriver';

export abstract class BasePage {
  protected readonly timeoutMs = 15_000;

  constructor(
    protected readonly driver: WebDriver,
    protected readonly baseUrl = process.env.BASE_URL ?? 'http://localhost:4200',
  ) {}

  protected async waitLocated(locator: By): Promise<WebElement> {
    return this.driver.wait(until.elementLocated(locator), this.timeoutMs);
  }

  protected async waitClickable(element: WebElement): Promise<void> {
    await this.driver.wait(until.elementIsEnabled(element), this.timeoutMs);
    await this.driver.wait(until.elementIsVisible(element), this.timeoutMs);
  }

  protected async clearAndType(element: WebElement, text: string): Promise<void> {
    await element.clear();
    await element.sendKeys(text);
  }

  protected async acceptBrowserConfirm(): Promise<void> {
    await this.driver.wait(until.alertIsPresent(), this.timeoutMs);
    const alert = await this.driver.switchTo().alert();
    await alert.accept();
  }

  protected xpathLiteral(value: string): string {
    if (!value.includes("'")) return `'${value}'`;
    if (!value.includes('"')) return `"${value}"`;
    const parts = value.split("'");
    return `concat('${parts.join("', \"'\", '")}')`;
  }

  protected rowByCellText(columnClass: string, text: string): By {
    return By.xpath(
      `//table[contains(@class,'data-table')]//tbody/tr[td[contains(@class,'${columnClass}') and normalize-space()=${this.xpathLiteral(text)}]]`,
    );
  }
}
