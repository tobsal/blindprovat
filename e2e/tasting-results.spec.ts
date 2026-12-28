import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { joinTasting } from "@/repositories/participants";
import { saveRating, type RatingValues } from "@/repositories/ratings";
import {
  createLiveTasting,
  createTestOwners,
  noTasteClocks,
} from "@/test-support/fixtures";
import {
  advanceTastingStatus,
  setShowIndividualScores,
} from "@/repositories/tastings";
import { unwrap } from "@/test-support/unwrap";
import { logInAsAdmin } from "./auth";

const owners = createTestOwners();
test.afterAll(() => owners.cleanUp());

const noText: Omit<RatingValues, "score"> = {
  note: null,
  tags: [],
  appearance: [],
  guess: null,
  ...noTasteClocks,
};

test("admin ser resultatet med smeknamn efter avslöjandet", async ({
  context,
  page,
}) => {
  const { ownerId, tasting, participant, openWineId } =
    await createLiveTasting(owners);
  const lisa = unwrap(
    await joinTasting({ code: tasting.code, displayName: "Lisa" }),
    "Kunde inte gå med",
  );
  await saveRating(participant, openWineId, { ...noText, score: 8, body: 8 });
  await saveRating(lisa.participant, openWineId, {
    ...noText,
    score: 6,
    body: 11,
    acidity: 7,
  });

  await logInAsAdmin(context, ownerId);
  await page.goto(`/admin/tastings/${tasting.id}`);
  // Resultatet visas inte medan provningen pågår.
  await expect(page.getByRole("heading", { name: "Resultat" })).toHaveCount(0);

  await page.getByRole("button", { name: "Avsluta och avslöja" }).click();
  await page.getByRole("button", { name: "Ja, avsluta" }).click();

  const results = page.getByRole("region", { name: "Resultat" });
  await expect(results).toBeVisible();
  await expect(results).toContainText("Barolo Castiglione");
  await expect(results).toContainText("Gruppens snitt: 7 av 10");
  await expect(results).toContainText(
    "Smakklockor (snitt av 12): Fyllighet 9,5 · Fruktsyra 7",
  );
  await expect(results).toContainText("Kim");
  await expect(results).toContainText("Lisa");
  await expect(results).toContainText("Lägst 6 · högst 8 · 2 betyg");
  await expect(results).not.toContainText("Ditt betyg");
});

test("deltagaren ser resultatet med smeknamn och eget betyg när provningen avslöjas", async ({
  context,
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  const { ownerId, tasting, participant, openWineId } =
    await createLiveTasting(owners);
  const lisa = unwrap(
    await joinTasting({ code: tasting.code, displayName: "Lisa" }),
    "Kunde inte gå med",
  );
  await saveRating(participant, openWineId, { ...noText, score: 8 });
  await saveRating(lisa.participant, openWineId, {
    ...noText,
    score: 6,
    note: "Mörka körsbär",
    body: 8,
  });
  await context.addCookies([
    {
      name: "participant_session",
      value: lisa.sessionToken,
      url: "http://localhost:3000",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);

  await page.goto("/tasting");
  // Före avslöjandet syns varken vinnamn eller resultat.
  await expect(page.getByText("Barolo Castiglione")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("262708");
  await expect(page.getByRole("heading", { name: "Resultat" })).toHaveCount(0);

  // Inte heller vinsidan visar vinets uppgifter före avslöjandet.
  await page.goto("/tasting/wines/1");
  await expect(page.getByRole("button", { name: "Spara betyg" })).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Barolo Castiglione");
  await expect(page.locator("body")).not.toContainText("Systembolaget:");
  await page.goto("/tasting");

  await advanceTastingStatus(ownerId, tasting.id, "live");

  // Sidan hämtas på nytt av pollingen, utan omladdning.
  const results = page.getByRole("region", { name: "Resultat" });
  await expect(results).toBeVisible({ timeout: 10_000 });
  await expect(results).toContainText("Barolo Castiglione");
  await expect(results).toContainText("Ditt betyg: 6 av 10");
  await expect(results).toContainText("Artikelnummer 262708");
  await expect(results).toContainText(
    "Enligt Systembolaget (av 12): Fyllighet 10 · Strävhet 11 · Fruktsyra 9",
  );
  const systembolagetLink = results.getByRole("link", {
    name: "Hitta vinet på Systembolaget (öppnas i ny flik)",
  });
  await expect(systembolagetLink.first()).toHaveAttribute(
    "href",
    "https://www.systembolaget.se/sortiment/?q=262708",
  );
  await expect(systembolagetLink.first()).toHaveAttribute("target", "_blank");
  await expect(results).toContainText("Gruppens snitt: 7 av 10");
  // Admin har inte valt att visa allas poäng.
  await expect(results).not.toContainText("Deltagarnas betyg");
  await expect(results).not.toContainText("Kim");

  // Det egna betyget med anteckningen nås från vinet i resultatet.
  await results.getByRole("link", { name: "Barolo Castiglione" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Barolo Castiglione" }),
  ).toBeVisible();
  await expect(page.getByText("6 av 10", { exact: true })).toBeVisible();
  await expect(page.getByText("Mörka körsbär")).toBeVisible();
  await expect(
    page.getByText("Fyllighet 8 av 12 (Systembolaget: 10)"),
  ).toBeVisible();
  await expect(
    page.getByText("Strävhet: inte angivet (Systembolaget: 11)"),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Spara betyg" })).toHaveCount(
    0,
  );

  await page.getByRole("link", { name: "Tillbaka till resultatet" }).click();
  await expect(results).toBeVisible();
});

test("admin väljer att deltagarna får se allas poäng", async ({
  context,
  page,
}) => {
  const { ownerId, tasting, participant, openWineId } =
    await createLiveTasting(owners);
  const lisa = unwrap(
    await joinTasting({ code: tasting.code, displayName: "Lisa" }),
    "Kunde inte gå med",
  );
  await saveRating(participant, openWineId, { ...noText, score: 8 });
  await saveRating(lisa.participant, openWineId, { ...noText, score: 6 });

  await logInAsAdmin(context, ownerId);
  await page.goto(`/admin/tastings/${tasting.id}`);
  const checkbox = page.getByRole("checkbox", {
    name: "Visa allas poäng för deltagarna",
  });
  await expect(checkbox).not.toBeChecked();
  await checkbox.check();
  await expect(
    page.getByText("Deltagarna får se allas poäng efter avslöjandet."),
  ).toBeVisible();
  await page.reload();
  await expect(checkbox).toBeChecked();

  await advanceTastingStatus(ownerId, tasting.id, "live");
  await context.addCookies([
    {
      name: "participant_session",
      value: lisa.sessionToken,
      url: "http://localhost:3000",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/tasting");

  const scores = page.getByRole("region", { name: "Deltagarnas betyg" });
  await expect(scores).toContainText(/Kim.*Barolo Castiglione: 8 av 10/);
  await expect(scores).toContainText(
    /Lisa \(du\).*Barolo Castiglione: 6 av 10/,
  );
});

test("deltagaren delar och laddar ner sitt resultat utan andras poäng", async ({
  context,
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  // Den riktiga delningsmenyn går inte att styra, så det som delas fångas upp.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data: ShareData) => {
        document.documentElement.dataset.shared = data.text;
      },
    });
  });
  const { ownerId, tasting, participant, openWineId } =
    await createLiveTasting(owners);
  const lisa = unwrap(
    await joinTasting({ code: tasting.code, displayName: "Lisa" }),
    "Kunde inte gå med",
  );
  // Andras poäng visas på sidan, men ska ändå inte följa med.
  unwrap(
    await setShowIndividualScores(ownerId, tasting.id, true),
    "Kunde inte visa allas poäng",
  );
  await saveRating(participant, openWineId, {
    ...noText,
    score: 9,
    note: "Läder och tjära",
  });
  await saveRating(lisa.participant, openWineId, {
    ...noText,
    score: 6,
    note: "Mörka körsbär",
  });
  await context.addCookies([
    {
      name: "participant_session",
      value: lisa.sessionToken,
      url: "http://localhost:3000",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);

  await page.goto("/tasting");
  await expect(page.getByRole("heading", { name: "Alla viner" })).toBeVisible();
  const downloadButton = page.getByRole("button", { name: "Ladda ner" });
  await expect(downloadButton).toHaveCount(0);

  await advanceTastingStatus(ownerId, tasting.id, "live");
  await page.reload();
  await expect(
    page.getByRole("region", { name: "Deltagarnas betyg" }),
  ).toContainText("Kim");

  const downloadPromise = page.waitForEvent("download");
  await downloadButton.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("blindprovning.txt");
  const file = await readFile(await download.path(), "utf8");
  expect(file).toContain("Barolo Castiglione");
  expect(file).toContain("Mitt betyg: 6 av 10");
  expect(file).toContain("Gruppens snitt: 7,5 av 10");
  expect(file).toContain("Min anteckning: Mörka körsbär");
  expect(file).not.toContain("Kim");
  expect(file).not.toContain("9 av 10");
  expect(file).not.toContain("Läder och tjära");

  await page.getByRole("button", { name: "Dela resultatet" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-shared",
    file.replace("\uFEFF", ""),
  );
});
