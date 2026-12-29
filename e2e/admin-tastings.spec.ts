import { expect, test, type Page } from "@playwright/test";
import { joinTasting } from "@/repositories/participants";
import { saveRating } from "@/repositories/ratings";
import { listWinesForParticipant } from "@/repositories/wines";
import { createTestOwners, noTasteClocks } from "@/test-support/fixtures";
import { unwrap } from "@/test-support/unwrap";
import { logInAsAdmin } from "./auth";

const owners = createTestOwners();
test.afterAll(() => owners.cleanUp());

// Bekräftelser visas som toasts i live-regionen överst på sidan.
function toast(page: Page, text: string | RegExp) {
  return page.getByRole("status").getByText(text);
}

async function openAddWineForm(page: Page) {
  await page.getByRole("button", { name: "Lägg till vin" }).click();
  const form = page.getByRole("form", { name: "Lägg till vin" });
  await expect(form.getByLabel("Namn", { exact: true })).toBeFocused();
  return form;
}

test("utloggad besökare skickas till inloggningen", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("heading", { name: "Logga in" })).toBeVisible();
});

test("admin skapar en provning och ser den i listan", async ({
  context,
  page,
}) => {
  await logInAsAdmin(context, owners.createOwnerId());
  await page.goto("/admin");
  await expect(page.getByText("Du har inga provningar än.")).toBeVisible();

  await page.getByRole("link", { name: "Ny provning" }).click();
  await page.getByLabel("Namn på provningen").fill("E2E-provning");
  await page.getByRole("button", { name: "Skapa provning" }).click();

  await expect(
    page.getByRole("heading", { name: "E2E-provning" }),
  ).toBeVisible();
  await expect(page.getByTestId("tasting-code")).toHaveText(
    /^[A-Z2-9]{5}-[A-Z2-9]{5}$/,
  );
  await expect(
    page.getByText("Deltagarna går till localhost:3000"),
  ).toBeVisible();
  await expect(page.getByText("Status: Förbereds")).toBeVisible();

  const addForm = page.getByRole("form", { name: "Lägg till vin" });
  const addButton = page.getByRole("button", { name: "Lägg till vin" });
  await expect(addButton).toHaveAttribute("aria-expanded", "false");
  await expect(addForm).toHaveCount(0);
  await openAddWineForm(page);
  await expect(addButton).toHaveAttribute("aria-expanded", "true");
  await page.getByLabel("Namn", { exact: true }).fill("Barolo");
  await page.getByLabel("Producent (valfritt)").fill("Vietti");
  await page.getByLabel("Region (valfritt)").fill("Piemonte");
  await page.getByLabel("Land (valfritt)").fill("Italien");
  await page.getByLabel("Årgång (valfritt)").fill("2019");
  await page
    .getByLabel("Artikelnummer på Systembolaget (valfritt)")
    .fill("2627 08");
  await page.getByLabel("Rött", { exact: true }).check();
  await page.getByRole("button", { name: "Spara" }).click();
  await expect(toast(page, "Vin 1 är tillagt.")).toBeVisible();
  await expect(page.getByRole("listitem")).toContainText(
    "Vin 1 – Barolo, Piemonte, Italien, 2019",
  );
  await expect(
    page.getByRole("link", { name: "Hitta vinet på Systembolaget" }),
  ).toHaveAttribute("href", "https://www.systembolaget.se/sortiment/?q=262708");
  await expect(addForm).toHaveCount(0);
  await expect(addButton).toBeFocused();

  await openAddWineForm(page);
  await page.getByLabel("Namn", { exact: true }).fill("Chianti");
  await page.getByLabel("Rött", { exact: true }).check();
  await page.getByRole("button", { name: "Spara" }).click();
  await expect(page.getByRole("listitem")).toContainText([
    "Vin 1 – Barolo, Piemonte, Italien, 2019",
    "Vin 2 – Chianti, Årgångslöst",
  ]);
  // Ett vin utan artikelnummer får varken nummer eller länk.
  await expect(page.getByRole("listitem").nth(0)).toContainText(
    "Artikelnummer 262708 · Hitta vinet på Systembolaget",
  );
  await expect(page.getByRole("listitem").nth(1)).not.toContainText(
    "Artikelnummer",
  );
  await expect(
    page.getByRole("link", { name: "Hitta vinet på Systembolaget" }),
  ).toHaveCount(1);

  await page.getByRole("link", { name: "Till dina provningar" }).click();
  await expect(page.getByRole("link", { name: /E2E-provning/ })).toBeVisible();

  // Sidhuvudet leder tillbaka till adminstarten.
  await page.getByRole("link", { name: /E2E-provning/ }).click();
  await page.getByRole("link", { name: "Blindprovat – admin" }).click();
  await expect(page).toHaveURL(/\/admin$/);
});

test("tomt namn ger ett fel vid fältet", async ({ context, page }) => {
  await logInAsAdmin(context, owners.createOwnerId());
  await page.goto("/admin/tastings/new");
  await page.getByRole("button", { name: "Skapa provning" }).click();

  const nameField = page.getByLabel("Namn på provningen");
  await expect(nameField).toBeFocused();
  await expect(nameField).toHaveAttribute("aria-invalid", "true");
  await expect(nameField).toHaveAccessibleDescription(
    "Fel: Ange provningens namn",
  );
});

test("formuläret för nytt vin stängs med Avbryt och Esc utan att spara", async ({
  context,
  page,
}) => {
  await logInAsAdmin(context, owners.createOwnerId());
  await page.goto("/admin/tastings/new");
  await page.getByLabel("Namn på provningen").fill("Ångra vin");
  await page.getByRole("button", { name: "Skapa provning" }).click();

  const addButton = page.getByRole("button", { name: "Lägg till vin" });
  const addForm = await openAddWineForm(page);
  const nameField = addForm.getByLabel("Namn", { exact: true });
  await nameField.fill("Barolo");
  await addForm.getByRole("button", { name: "Avbryt" }).click();
  await expect(addForm).toHaveCount(0);
  await expect(addButton).toBeFocused();

  await openAddWineForm(page);
  await expect(nameField).toHaveValue("");
  await nameField.fill("Chianti");
  await page.keyboard.press("Escape");
  await expect(addForm).toHaveCount(0);
  await expect(addButton).toBeFocused();
  await expect(page.getByText("Inga viner tillagda än.")).toBeVisible();
});

test("ogiltig årgång ger fel och behåller det som skrivits", async ({
  context,
  page,
}) => {
  await logInAsAdmin(context, owners.createOwnerId());
  await page.goto("/admin/tastings/new");
  await page.getByLabel("Namn på provningen").fill("Felprovning");
  await page.getByRole("button", { name: "Skapa provning" }).click();

  await openAddWineForm(page);
  await page.getByLabel("Namn", { exact: true }).fill("Barolo");
  await page.getByLabel("Årgång (valfritt)").fill("1899");
  await page.getByLabel("Rött", { exact: true }).check();
  await page.getByRole("button", { name: "Spara" }).click();

  const vintageField = page.getByLabel("Årgång (valfritt)");
  await expect(vintageField).toBeFocused();
  await expect(vintageField).toHaveAccessibleDescription(
    "Lämna tomt om vinet är årgångslöst. Fel: Årgången måste vara mellan 1900 och i år",
  );
  await expect(vintageField).toHaveValue("1899");
  await expect(page.getByLabel("Namn", { exact: true })).toHaveValue("Barolo");
  await expect(page.getByText("Inga viner tillagda än.")).toBeVisible();
});

test("vin utan vintyp ger ett fel vid vintypen", async ({ context, page }) => {
  await logInAsAdmin(context, owners.createOwnerId());
  await page.goto("/admin/tastings/new");
  await page.getByLabel("Namn på provningen").fill("Vintypsprovning");
  await page.getByRole("button", { name: "Skapa provning" }).click();

  await openAddWineForm(page);
  await page.getByLabel("Namn", { exact: true }).fill("Barolo");
  await page.getByRole("button", { name: "Spara" }).click();

  await expect(
    page.getByRole("group", { name: "Vintyp" }),
  ).toHaveAccessibleDescription("Fel: Välj vintyp");
  await expect(page.getByLabel("Rött", { exact: true })).toBeFocused();
  await expect(page.getByLabel("Namn", { exact: true })).toHaveValue("Barolo");
  await expect(page.getByText("Inga viner tillagda än.")).toBeVisible();
});

test("utan uppkoppling finns inmatningen kvar och går att skicka igen", async ({
  context,
  page,
}) => {
  await logInAsAdmin(context, owners.createOwnerId());
  await page.goto("/admin/tastings/new");
  await page.getByLabel("Namn på provningen").fill("Offlineprovning");
  await page.getByRole("button", { name: "Skapa provning" }).click();

  await openAddWineForm(page);
  await page.getByLabel("Namn", { exact: true }).fill("Barolo");
  await page.getByLabel("Producent (valfritt)").fill("Vietti");
  await context.setOffline(true);
  await page.getByLabel("Rött", { exact: true }).check();
  await page.getByRole("button", { name: "Spara" }).click();

  await expect(
    page.getByRole("alert").filter({ hasText: "Ingen uppkoppling" }),
  ).toBeVisible();
  await expect(page.getByLabel("Namn", { exact: true })).toHaveValue("Barolo");
  await expect(page.getByLabel("Producent (valfritt)")).toHaveValue("Vietti");

  await expect(page.getByLabel("Rött", { exact: true })).toBeChecked();
  await context.setOffline(false);
  await page.getByRole("button", { name: "Spara" }).click();
  await expect(toast(page, "Vin 1 är tillagt.")).toBeVisible();
});

test("admin ändrar och tar bort viner innan provningen startar", async ({
  context,
  page,
}) => {
  await logInAsAdmin(context, owners.createOwnerId());
  await page.goto("/admin/tastings/new");
  await page.getByLabel("Namn på provningen").fill("Ändra och ta bort");
  await page.getByRole("button", { name: "Skapa provning" }).click();
  for (const name of ["Barolo", "Chianti", "Rioja"]) {
    const addForm = await openAddWineForm(page);
    await addForm.getByLabel("Namn", { exact: true }).fill(name);
    await addForm.getByLabel("Rött", { exact: true }).check();
    await addForm.getByRole("button", { name: "Spara" }).click();
    await expect(page.getByRole("listitem").getByText(name)).toBeVisible();
  }

  // Knapparna för ett vin ligger på en rad, även i mobilbredd.
  await page.setViewportSize({ width: 375, height: 800 });
  const editBox = await page
    .getByRole("button", { name: "Ändra Vin 2" })
    .boundingBox();
  const deleteBox = await page
    .getByRole("button", { name: "Ta bort Vin 2" })
    .boundingBox();
  expect(deleteBox?.y).toBe(editBox?.y);

  const edit = page.getByRole("button", { name: "Ändra Vin 2" });
  await edit.click();
  await expect(edit).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("button", { name: "Ta bort Vin 2" })).toHaveCount(
    0,
  );
  const editForm = page.getByRole("form", { name: "Ändra Vin 2" });
  const nameField = editForm.getByLabel("Namn", { exact: true });
  await expect(nameField).toBeFocused();
  await expect(nameField).toHaveValue("Chianti");
  await expect(editForm.getByLabel("Rött", { exact: true })).toBeChecked();

  await nameField.fill("");
  await editForm.getByRole("button", { name: "Spara" }).click();
  await expect(nameField).toBeFocused();
  await expect(nameField).toHaveAccessibleDescription("Fel: Ange vinets namn");

  await nameField.fill("Chianti Classico");
  await editForm.getByLabel("Årgång (valfritt)").fill("2020");
  await editForm.getByRole("button", { name: "Spara" }).click();
  await expect(editForm).toHaveCount(0);
  await expect(edit).toBeFocused();
  await expect(
    page.getByRole("button", { name: "Ta bort Vin 2" }),
  ).toBeVisible();
  await expect(toast(page, "Vin 2 är ändrat.")).toBeVisible();
  await expect(page.getByRole("listitem").nth(1)).toContainText(
    "Vin 2 – Chianti Classico, 2020",
  );

  await page.getByRole("button", { name: "Ta bort Vin 1" }).click();
  const dialog = page.getByRole("dialog", { name: "Ta bort Vin 1?" });
  await expect(dialog.getByRole("button", { name: "Avbryt" })).toBeFocused();
  await dialog.getByRole("button", { name: "Ja, ta bort" }).click();

  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Viner" })).toBeFocused();
  await expect(
    page.getByRole("status").filter({ hasText: "Vin 1 är borttaget" }),
  ).toBeVisible();
  await expect(page.getByRole("listitem")).toContainText([
    "Vin 1 – Chianti Classico, 2020",
    "Vin 2 – Rioja, Årgångslöst",
  ]);
  await expect(page.getByRole("listitem")).toHaveCount(2);

  await page.getByRole("button", { name: "Starta provningen" }).click();
  await expect(page.getByText("Status: Pågår")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^(Ändra|Ta bort) Vin/ }),
  ).toHaveCount(0);
});

test("admin ändrar ordning på vinerna innan provningen startar", async ({
  context,
  page,
}) => {
  await logInAsAdmin(context, owners.createOwnerId());
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/admin/tastings/new");
  await page.getByLabel("Namn på provningen").fill("Ändra ordning");
  await page.getByRole("button", { name: "Skapa provning" }).click();
  const rows = page.getByRole("listitem");
  const moveButtons = page.getByRole("button", { name: /^Flytta/ });
  for (const name of ["Barolo", "Chianti", "Rioja"]) {
    const addForm = await openAddWineForm(page);
    await addForm.getByLabel("Namn", { exact: true }).fill(name);
    await addForm.getByLabel("Rött", { exact: true }).check();
    await addForm.getByRole("button", { name: "Spara" }).click();
    await expect(rows.getByText(name)).toBeVisible();
    // Ett ensamt vin har ingenstans att flyttas.
    if (name === "Barolo") await expect(moveButtons).toHaveCount(0);
  }
  await expect(moveButtons).toHaveCount(6);
  const hasHorizontalScroll = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(hasHorizontalScroll).toBe(false);

  // Fokus följer med vinet, så samma knapp går att trycka flera gånger.
  await page.getByRole("button", { name: "Flytta upp Vin 3" }).focus();
  await page.keyboard.press("Enter");
  await expect(toast(page, "Rioja är nu Vin 2.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Flytta upp Vin 2" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(toast(page, "Rioja är nu Vin 1.")).toBeVisible();
  const upFirst = page.getByRole("button", { name: "Flytta upp Vin 1" });
  await expect(upFirst).toBeFocused();
  await expect(upFirst).toHaveAttribute("aria-disabled", "true");

  const down = page.getByRole("button", { name: "Flytta ner Vin 2" });
  await down.focus();
  await page.keyboard.press("Enter");
  await expect(toast(page, "Barolo är nu Vin 3.")).toBeVisible();
  const downLast = page.getByRole("button", { name: "Flytta ner Vin 3" });
  await expect(downLast).toBeFocused();
  await expect(downLast).toHaveAttribute("aria-disabled", "true");

  const newOrder = ["Vin 1 – Rioja", "Vin 2 – Chianti", "Vin 3 – Barolo"];
  await expect(rows).toContainText(newOrder);
  await page.reload();
  await expect(rows).toContainText(newOrder);

  await page.getByRole("button", { name: "Starta provningen" }).click();
  await expect(page.getByText("Status: Pågår")).toBeVisible();
  await expect(moveButtons).toHaveCount(0);
});

test("admin fyller i Systembolagets smakklockor och ser dem i resultatet", async ({
  context,
  page,
}) => {
  const ownerId = owners.createOwnerId();
  await logInAsAdmin(context, ownerId);
  await page.goto("/admin/tastings/new");
  await page.getByLabel("Namn på provningen").fill("Facit");
  await page.getByRole("button", { name: "Skapa provning" }).click();

  const addForm = await openAddWineForm(page);
  const clocks = addForm.getByRole("group", {
    name: "Smakklockor enligt Systembolaget",
  });
  await addForm.getByLabel("Namn", { exact: true }).fill("Barolo");
  await expect(clocks).toHaveCount(0);

  // Vintypen styr vilka klockor som går att fylla i.
  await addForm.getByLabel("Vitt", { exact: true }).check();
  await expect(clocks.getByLabel("Sötma (valfritt)")).toBeVisible();
  await expect(clocks.getByLabel("Strävhet (valfritt)")).toHaveCount(0);
  await addForm.getByLabel("Rött", { exact: true }).check();
  await expect(clocks.getByLabel("Sötma (valfritt)")).toHaveCount(0);

  const body = clocks.getByLabel("Fyllighet (valfritt)");
  await body.fill("13");
  await clocks.getByLabel("Strävhet (valfritt)").fill("11");
  await addForm.getByRole("button", { name: "Spara" }).click();
  await expect(body).toBeFocused();
  await expect(body).toHaveValue("13");
  await expect(body).toHaveAccessibleDescription(
    /Fel: Välj ett värde mellan 1 och 12 eller lämna tomt/,
  );
  await body.fill("10");
  await addForm.getByRole("button", { name: "Spara" }).click();
  await expect(toast(page, "Vin 1 är tillagt.")).toBeVisible();
  await expect(addForm).toHaveCount(0);

  await page.getByRole("button", { name: "Ändra Vin 1" }).click();
  const editForm = page.getByRole("form", { name: "Ändra Vin 1" });
  await expect(editForm.getByLabel("Fyllighet (valfritt)")).toHaveValue("10");
  await editForm.getByLabel("Fyllighet (valfritt)").fill("9");
  await editForm.getByRole("button", { name: "Spara" }).click();
  await expect(toast(page, "Vin 1 är ändrat.")).toBeVisible();

  const code = await page.getByTestId("tasting-code").innerText();
  await page.getByRole("button", { name: "Starta provningen" }).click();
  await page.getByRole("button", { name: "Öppna Vin 1" }).click();
  await expect(toast(page, "Vin 1 är öppet för betyg.")).toBeVisible();

  const { participant } = unwrap(
    await joinTasting({
      code: code.replace("-", ""),
      displayName: "Kim",
    }),
    "Kunde inte gå med",
  );
  const [wine] = await listWinesForParticipant(participant);
  unwrap(
    await saveRating(participant, wine.id, {
      score: 7,
      note: null,
      tags: [],
      appearance: [],
      guess: null,
      ...noTasteClocks,
    }),
    "Kunde inte spara betyget",
  );

  await page.getByRole("button", { name: "Avsluta och avslöja" }).click();
  await page.getByRole("button", { name: "Ja, avsluta" }).click();
  await expect(page.getByRole("region", { name: "Resultat" })).toContainText(
    "Enligt Systembolaget (av 12): Fyllighet 9 · Strävhet 11",
  );
});

test("okänd eller ogiltig provning ger samma sida", async ({
  context,
  page,
}) => {
  await logInAsAdmin(context, owners.createOwnerId());
  for (const id of ["6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b", "abc"]) {
    await page.goto(`/admin/tastings/${id}`);
    await expect(
      page.getByRole("heading", { name: "Provningen finns inte" }),
    ).toBeVisible();
  }
});

test("admin startar och avslutar provningen", async ({ context, page }) => {
  await logInAsAdmin(context, owners.createOwnerId());
  await page.goto("/admin/tastings/new");
  await page.getByLabel("Namn på provningen").fill("Statusprovning");
  await page.getByRole("button", { name: "Skapa provning" }).click();

  const start = page.getByRole("button", { name: "Starta provningen" });
  await expect(start).toBeDisabled();
  await expect(start).toHaveAccessibleDescription(
    "Lägg till minst ett vin innan du startar.",
  );

  await openAddWineForm(page);
  await page.getByLabel("Namn", { exact: true }).fill("Barolo");
  await page.getByLabel("Rött", { exact: true }).check();
  await page.getByRole("button", { name: "Spara" }).click();
  await expect(page.getByRole("listitem")).toHaveCount(1);

  await start.click();
  await expect(page.getByText("Status: Pågår")).toBeVisible();
  await expect(
    page.getByRole("status").filter({ hasText: "Provningen har startat." }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Lägg till vin" })).toHaveCount(
    0,
  );

  const reveal = page.getByRole("button", { name: "Avsluta och avslöja" });
  await expect(reveal).toBeFocused();
  await reveal.click();
  await page.getByRole("button", { name: "Avbryt" }).click();
  await expect(reveal).toBeFocused();
  await expect(page.getByText("Status: Pågår")).toBeVisible();

  await reveal.click();
  await expect(page.getByText(/Deltagarna får se vinerna/)).toBeFocused();
  await page.getByRole("button", { name: "Ja, avsluta" }).click();
  await expect(page.getByText("Status: Avslöjad")).toBeVisible();
  await expect(toast(page, /vinerna är avslöjade/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Resultat" })).toBeFocused();
  await expect(
    page.getByRole("button", { name: /Starta|Avsluta/ }),
  ).toHaveCount(0);
});

test("admin öppnar och stänger viner och deltagaren ser det utan omladdning", async ({
  browser,
  context,
  page,
}) => {
  await logInAsAdmin(context, owners.createOwnerId());
  await page.goto("/admin/tastings/new");
  await page.getByLabel("Namn på provningen").fill("Öppna och stäng");
  await page.getByRole("button", { name: "Skapa provning" }).click();
  for (const name of ["Barolo", "Chianti"]) {
    await openAddWineForm(page);
    await page.getByLabel("Namn", { exact: true }).fill(name);
    await page.getByLabel("Rött", { exact: true }).check();
    await page.getByRole("button", { name: "Spara" }).click();
    await expect(page.getByRole("listitem").getByText(name)).toBeVisible();
  }
  // Koden skrivs in som den visas, med bindestreck.
  const code = await page.getByTestId("tasting-code").innerText();
  expect(code).toContain("-");
  await page.getByRole("button", { name: "Starta provningen" }).click();

  const participantContext = await browser.newContext();
  const participant = await participantContext.newPage();
  await participant.goto("/");
  await participant.getByLabel("Provningskod").fill(code);
  await participant.getByLabel("Ditt namn").fill("Lisa");
  await participant.getByRole("button", { name: "Gå med" }).click();
  const firstWine = participant.getByRole("listitem").nth(0);
  await expect(firstWine).toContainText("Inte öppet");

  const wineRows = page
    .getByRole("region", { name: "Viner" })
    .getByRole("listitem");
  const firstRow = wineRows.nth(0);
  await expect(firstRow).toContainText("Stängt");
  const open = page.getByRole("button", { name: "Öppna Vin 1" });
  await open.click();
  await expect(toast(page, "Vin 1 är öppet för betyg.")).toBeVisible();
  await expect(firstRow).toContainText("Öppet för betyg");
  await expect(wineRows.nth(1)).toContainText("Stängt");
  const close = page.getByRole("button", { name: "Stäng Vin 1" });
  await expect(close).toBeFocused();

  await expect(firstWine).toContainText("Öppet · inte betygsatt än", {
    timeout: 10_000,
  });

  await close.click();
  await expect(toast(page, "Vin 1 är stängt för betyg.")).toBeVisible();
  await expect(firstRow).toContainText("Stängt");
  await expect(firstWine).toContainText("Inte öppet", { timeout: 10_000 });

  await participantContext.close();
});

test("bekräftelser visas inte igen när admin kommer tillbaka till provningen", async ({
  context,
  page,
}) => {
  await logInAsAdmin(context, owners.createOwnerId());
  await page.goto("/admin/tastings/new");
  await page.getByLabel("Namn på provningen").fill("Tillbaka igen");
  await page.getByRole("button", { name: "Skapa provning" }).click();
  await openAddWineForm(page);
  await page.getByLabel("Namn", { exact: true }).fill("Barolo");
  await page.getByLabel("Rött", { exact: true }).check();
  await page.getByRole("button", { name: "Spara" }).click();
  await expect(toast(page, "Vin 1 är tillagt.")).toBeVisible();
  await page.getByRole("button", { name: "Starta provningen" }).click();
  await page.getByRole("button", { name: "Öppna Vin 1" }).click();
  await expect(toast(page, "Vin 1 är öppet för betyg.")).toBeVisible();
  const toasts = page.getByRole("button", { name: "Stäng meddelandet" });
  await expect(toasts).toHaveCount(0, { timeout: 15_000 });

  await page.getByRole("link", { name: "Till dina provningar" }).click();
  await page.getByRole("link", { name: /Tillbaka igen/ }).click();

  // Hade gamla bekräftelser visats igen skulle det nu finnas fler än en.
  await page.getByRole("button", { name: "Stäng Vin 1" }).click();
  await expect(toast(page, "Vin 1 är stängt för betyg.")).toBeVisible();
  await expect(toasts).toHaveCount(1);
});

test("fokus flyttas inte när admin kommer tillbaka till provningen", async ({
  context,
  page,
}) => {
  await logInAsAdmin(context, owners.createOwnerId());
  await page.goto("/admin/tastings/new");
  await page.getByLabel("Namn på provningen").fill("Fokus kvar");
  await page.getByRole("button", { name: "Skapa provning" }).click();
  await openAddWineForm(page);
  await page.getByLabel("Namn", { exact: true }).fill("Barolo");
  await page.getByLabel("Rött", { exact: true }).check();
  await page.getByRole("button", { name: "Spara" }).click();
  await expect(toast(page, "Vin 1 är tillagt.")).toBeVisible();
  const focusedInput = page.locator("input:focus");
  await openAddWineForm(page);
  await expect(focusedInput).toHaveCount(1);

  async function leaveAndReturn() {
    await page.getByRole("link", { name: "Till dina provningar" }).click();
    await page.getByRole("link", { name: /Fokus kvar/ }).click();
    await expect(
      page.getByRole("heading", { name: "Fokus kvar" }),
    ).toBeVisible();
    // Vänta så att en felaktig fokusflytt hade hunnit ske.
    await page.waitForTimeout(500);
  }

  await leaveAndReturn();
  await expect(
    page.getByRole("button", { name: "Lägg till vin" }),
  ).toHaveAttribute("aria-expanded", "true");
  await expect(focusedInput).toHaveCount(0);

  // Ändringsformuläret får fokus när det öppnas, men inte en gång till.
  const edit = page.getByRole("button", { name: "Ändra Vin 1" });
  await edit.click();
  await expect(focusedInput).toHaveValue("Barolo");
  await leaveAndReturn();
  await expect(edit).toHaveAttribute("aria-expanded", "true");
  await expect(focusedInput).toHaveCount(0);
});

test("admin tar bort en provning efter bekräftelse", async ({
  context,
  page,
}) => {
  await logInAsAdmin(context, owners.createOwnerId());
  await page.goto("/admin/tastings/new");
  await page.getByLabel("Namn på provningen").fill("Borttagningsprovning");
  await page.getByRole("button", { name: "Skapa provning" }).click();

  const deleteButton = page.getByRole("button", { name: "Ta bort provningen" });
  const dialog = page.getByRole("dialog", { name: "Ta bort provningen?" });

  await deleteButton.click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleDescription(/Det går inte att ångra/);
  await expect(dialog.getByRole("button", { name: "Avbryt" })).toBeFocused();
  await dialog.getByRole("button", { name: "Avbryt" }).click();
  await expect(dialog).toBeHidden();
  await expect(deleteButton).toBeFocused();

  await deleteButton.click();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(
    page.getByRole("heading", { name: "Borttagningsprovning" }),
  ).toBeVisible();

  await deleteButton.click();
  await dialog.getByRole("button", { name: "Ja, ta bort" }).click();

  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByText("Du har inga provningar än.")).toBeVisible();
});
