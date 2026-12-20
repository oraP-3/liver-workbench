import { expect, test } from "@playwright/test";

test("架空ALD症例の主要画面を操作してスクリーンショットを保存できる", async ({
  page,
}, testInfo) => {
  await page.goto("./");
  await expect(
    page.getByText("Liver Workbench", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("tab", { name: "共通スコア" })).toBeVisible();
  await page.getByRole("button", { name: "症例一覧" }).click();
  await page.getByRole("button", { name: "JAS・MDF・Lille確認用ALD" }).click();
  await page.getByRole("tab", { name: "ALD 2022" }).click();
  await expect(
    page.getByRole("heading", { name: "JAS", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("15点", { exact: true })).toBeVisible();
  if (testInfo.project.name.includes("mobile")) {
    await page.getByRole("button", { name: "入力を閉じる" }).click();
    await expect(
      page.getByRole("button", { name: "入力を開く" }),
    ).toBeVisible();
  }
  await page.screenshot({
    path: testInfo.outputPath(`v1-ald-${testInfo.project.name}.png`),
    fullPage: true,
  });
});

test("急性肝不全の移植連携表示をスクリーンショットで確認できる", async ({
  page,
}, testInfo) => {
  await page.goto("./");
  await page.getByRole("button", { name: "症例一覧" }).click();
  await page
    .getByRole("button", { name: "昏睡型急性肝不全・移植連携表示" })
    .click();
  await page.getByRole("tab", { name: "肝不全・ACLF" }).click();
  await expect(
    page.getByRole("heading", {
      name: "昏睡型急性肝不全・LOHFと移植評価",
    }),
  ).toBeVisible();
  await expect(page.getByText(/自施設で肝移植を実施しない/)).toBeVisible();
  if (testInfo.project.name.includes("mobile")) {
    await page.getByRole("button", { name: "入力を閉じる" }).click();
  }
  await page.screenshot({
    path: testInfo.outputPath(`v1-liver-failure-${testInfo.project.name}.png`),
    fullPage: true,
  });
});

test("HBVとHCVの治療参照画面を確認できる", async ({ page }, testInfo) => {
  await page.goto("./");
  await page.getByRole("button", { name: "症例一覧" }).click();
  await page.getByRole("button", { name: "HBV慢性肝炎増悪・治療対象" }).click();
  await page.getByRole("tab", { name: "HBV 第5版" }).click();
  await expect(
    page.getByText("治療対象の数値条件に対応", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "症例一覧" }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("button", { name: "HCV非代償性肝硬変・DAA候補" })
    .click();
  await page.getByRole("tab", { name: "HCV 8.4" }).click();
  await expect(
    page.getByRole("heading", { name: "非代償性肝硬変とChild-Pugh" }),
  ).toBeVisible();
  if (testInfo.project.name.includes("mobile")) {
    await page.getByRole("button", { name: "入力を閉じる" }).click();
  }
  await page.screenshot({
    path: testInfo.outputPath(`v1-hbv-hcv-${testInfo.project.name}.png`),
    fullPage: true,
  });
});

test("初回読込後にオフラインでアプリシェルを再表示できる", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByText("Liver Workbench", { exact: true }),
  ).toBeVisible();
});

test("番号変更前のバックアップを復元しても保存・削除が別々にできる", async ({
  page,
}) => {
  await page.goto("./");
  const click = (name: string) =>
    page
      .getByRole("button", {
        name,
        exact: name !== "バックアップ" && name !== "症例一覧",
      })
      .first()
      .click();
  const code = page.getByLabel(/症例整理番号/).first();
  await code.fill("TEST-A");
  await click("保存");
  await expect(
    page.getByText("症例をこのブラウザ内に保存しました。"),
  ).toBeVisible();
  await click("通知を閉じる");
  await click("バックアップ");
  const download = page.waitForEvent("download");
  await click("JSONを保存");
  const file = await (await download).path();
  await click("閉じる");
  await code.fill("TEST-B");
  await click("バックアップ");
  await page.locator("input[type=file]").setInputFiles(file);
  await click("インポートを実行");
  await expect(page.getByText(/保存してから復元/)).toBeVisible();
  await click("閉じる");
  await click("保存");
  await click("通知を閉じる");
  await click("バックアップ");
  await page.locator("input[type=file]").setInputFiles(file);
  await click("インポートを実行");
  await expect(
    page.getByText("バックアップをインポートしました。"),
  ).toBeVisible();
  await click("通知を閉じる");
  await expect(code).toHaveValue("TEST-B");
  await click("保存");
  await click("通知を閉じる");
  await click("症例一覧");
  const rows = page.locator(".case-list article");
  await expect(rows).toHaveCount(2);
  page.once("dialog", (d) => d.accept());
  await rows.filter({ hasText: "TEST-A" }).getByText("削除").click();
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("TEST-B");
});
