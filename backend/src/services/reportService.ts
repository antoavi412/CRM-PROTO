// reportService.ts
import { writeFileSync } from "fs";
import { Parser } from "json2csv";
import puppeteer from "puppeteer";

export async function saveCSVReport(jsonData: string, fileName: string) {
  const data = JSON.parse(jsonData);
  const parser = new Parser();
  const csv = parser.parse(data);
  writeFileSync(fileName + ".csv", csv);
  console.log(`CSV report saved: ${fileName}.csv`);
}

export async function savePDFReport(htmlContent: string, fileName: string) {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  await page.setContent(htmlContent);
  await page.pdf({ path: fileName + ".pdf", format: "A4" });
  await browser.close();
  console.log(`PDF report saved: ${fileName}.pdf`);
}