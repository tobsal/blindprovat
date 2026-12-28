import { expect, test } from "@playwright/test";
import { advanceTastingStatus, createTasting } from "@/repositories/tastings";
import { createLiveTasting, createTestOwners } from "@/test-support/fixtures";

const owners = createTestOwners();
test.afterAll(() => owners.cleanUp());

const unknownCodeMessage =
  "Vi hittar ingen provning med den koden. Kontrollera koden eller fråga den som håller i provningen.";

const sessionEndedMessage =
  "Provningen är borttagen, eller så har din session gått ut.";

test("deltagare går med via kod och landar i provningen", async ({ page }) => {
  const { tasting } = await createLiveTasting(owners);
  await page.goto("/");

  // Koden går att skriva med gemener och mellanslag.
  await page
    .getByLabel("Provningskod")
    .fill(tasting.code.toLowerCase().replace(/^(.{5})/, "$1 "));
  await page.getByLabel("Ditt namn").fill("Lisa");
  await page.getByRole("button", { name: "Gå med" }).click();

  await expect(page).toHaveURL(/\/tasting$/);
  await expect(
    page.getByRole("heading", { name: "Betyg", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Du är med som Lisa")).toBeVisible();

  // Sessionen finns kvar vid omladdning.
  await page.reload();
  await expect(page.getByText("Du är med som Lisa")).toBeVisible();

  // Sidhuvudet visar namnet på alla deltagarsidor och leder tillbaka till start.
  await page.getByRole("link", { name: "Betygsätt vin 1" }).click();
  await expect(page).toHaveURL(/\/tasting\/wines\/1$/);
  await expect(page.getByText("Du är med som Lisa")).toBeVisible();
  await page.getByRole("link", { name: "Blindprovat" }).click();
  await expect(page).toHaveURL(/\/tasting$/);
});

test("deltagare med session kan fortsätta från startsidan", async ({
  page,
}) => {
  // Mobilbredd och ett långt ord, som inte får ge sidledsrullning.
  await page.setViewportSize({ width: 375, height: 667 });
  const name = `Höstprovning ${"x".repeat(60)}`;
  const tasting = await createTasting(owners.createOwnerId(), { name });
  const continueLink = page.getByRole("link", { name: /^Fortsätt till/ });

  await page.goto("/");
  await expect(page.getByLabel("Provningskod")).toBeVisible();
  await expect(continueLink).toHaveCount(0);

  await page.getByLabel("Provningskod").fill(tasting.code);
  await page.getByLabel("Ditt namn").fill("Lisa");
  await page.getByRole("button", { name: "Gå med" }).click();
  await expect(page).toHaveURL(/\/tasting$/);

  await page.goto("/");
  await expect(continueLink).toHaveText(`Fortsätt till ${name}`);
  await expect(
    page.getByText(`Går du med i en annan provning lämnar du ${name}.`),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);

  // Länken är det första som går att nå med tangentbordet.
  await page.keyboard.press("Tab");
  await expect(continueLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/tasting$/);
  await expect(page.getByText("Du är med som Lisa")).toBeVisible();
});

test("fel kod ger ett fel vid fältet och behåller det som skrivits", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Provningskod").fill("ABCDE23456");
  await page.getByLabel("Ditt namn").fill("Lisa");
  await page.getByRole("button", { name: "Gå med" }).click();

  await expect(page.getByText(unknownCodeMessage)).toBeVisible();
  await expect(page.getByLabel("Provningskod")).toBeFocused();
  await expect(page.getByLabel("Provningskod")).toHaveValue("ABCDE23456");
  await expect(page.getByLabel("Ditt namn")).toHaveValue("Lisa");
});

test("en avslöjad provning ger samma svar som en okänd kod", async ({
  page,
}) => {
  const { ownerId, tasting } = await createLiveTasting(owners);
  await advanceTastingStatus(ownerId, tasting.id, "live");

  await page.goto("/");
  await page.getByLabel("Provningskod").fill(tasting.code);
  await page.getByLabel("Ditt namn").fill("Lisa");
  await page.getByRole("button", { name: "Gå med" }).click();

  await expect(page.getByText(unknownCodeMessage)).toBeVisible();
});

test("upptaget namn ger ett fel vid namnfältet", async ({ page }) => {
  const { tasting } = await createLiveTasting(owners);
  await page.goto("/");
  await page.getByLabel("Provningskod").fill(tasting.code);
  await page.getByLabel("Ditt namn").fill("Kim");
  await page.getByRole("button", { name: "Gå med" }).click();

  await expect(
    page.getByText("Det namnet används redan. Har du redan gått med?"),
  ).toBeVisible();
  await expect(page.getByLabel("Ditt namn")).toBeFocused();
  await expect(page.getByLabel("Provningskod")).toHaveValue(tasting.code);
});

test("utan session skickas besökaren från provningen till startsidan", async ({
  page,
}) => {
  await page.goto("/tasting");
  await expect(page).toHaveURL(/\/\?session=ended$/);
  await expect(page.getByText(sessionEndedMessage)).toBeVisible();
  await expect(page.getByLabel("Provningskod")).toBeVisible();
});

test("en ogiltig session förklaras på startsidan", async ({
  context,
  page,
}) => {
  // Rätt format, men ingen deltagare har token.
  await context.addCookies([
    {
      name: "participant_session",
      value: "a".repeat(43),
      url: "http://localhost:3000",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  await page.goto("/tasting");
  await expect(page).toHaveURL(/\/\?session=ended$/);
  await expect(page.getByText(sessionEndedMessage)).toBeVisible();
});

test("startsidan visar ingen förklaring vid ett vanligt besök", async ({
  page,
}) => {
  for (const url of ["/", "/?session=annat"]) {
    await page.goto(url);
    await expect(page.getByLabel("Provningskod")).toBeVisible();
    await expect(page.getByText(sessionEndedMessage)).toHaveCount(0);
  }
});
