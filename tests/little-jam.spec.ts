import { expect, test, type Page } from "@playwright/test";

async function openChat(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Chat with Little Jam" }).click();
  return page.getByRole("complementary", { name: "Chat with Little Jam" });
}

test("wallet mode without a connected provider does not send requests", async ({ page }) => {
  const chat = await openChat(page);
  await chat.getByRole("button", { name: "Use your own AI" }).click();
  await expect(chat.getByRole("button", { name: "Connect your AI" })).toBeVisible();
  await expect(chat.getByRole("button", { name: "Send" })).toBeDisabled();
  await chat.getByRole("button", { name: "Connect your AI" }).click();
  const picker = page.locator("dialog.aic-backdrop");
  await expect(picker).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(picker).not.toBeVisible();
  await expect(chat).toBeVisible();
  await chat.getByRole("button", { name: "Little Jam", exact: true }).click();
  await expect(chat.getByRole("textbox")).toBeEnabled();
});

test("the same interface routes hosted and wallet questions independently", async ({ page }) => {
  const hostedBodies: unknown[] = [];
  await page.route("**/api/little-jam", async (route) => {
    hostedBodies.push(route.request().postDataJSON());
    await route.fulfill({ json: { reply: "Hosted answer about React." } });
  });

  // An injected test wallet exercises the real published SDK without a
  // provider subscription, personal credentials, or paid inference.
  await page.addInitScript(() => {
    let connected = true;
    const walletMessages: unknown[] = [];
    Object.assign(window, {
      walletMessages,
      aiwallet: {
        isAIWallet: true,
        host: "extension",
        onLink: () => () => undefined,
        request: async (method: string, params: unknown, emit?: (event: unknown) => void) => {
          if (method === "disconnect") {
            connected = false;
            return {};
          }
          if (method === "status") {
            return connected
              ? { connected: true, providerName: "Test AI", model: "test-model" }
              : { connected: false };
          }
          if (method === "chat") {
            walletMessages.push(params);
            const answer = "Wallet answer about TypeScript.";
            emit?.({ kind: "start", providerName: "Test AI", model: "test-model" });
            emit?.({ kind: "text", delta: answer });
            return { message: { role: "assistant", content: answer }, finishReason: "stop", model: "test-model" };
          }
          return {};
        },
      },
    });
  });

  const chat = await openChat(page);
  await chat.getByRole("textbox").fill("What does Jamal build?");
  await chat.getByRole("button", { name: "Send" }).click();
  await expect(chat.getByText("Hosted answer about React.")).toBeVisible();

  await chat.getByRole("button", { name: "Use your own AI" }).click();
  await expect(chat.getByText("Connected · Test AI")).toBeVisible();
  await expect(chat.getByText("Hosted answer about React.")).not.toBeVisible();
  await chat.getByRole("textbox").fill("Does Jamal use TypeScript?");
  await chat.getByRole("button", { name: "Send" }).click();
  await expect(chat.getByText("Wallet answer about TypeScript.")).toBeVisible();
  await expect(chat.getByRole("button", { name: "Send" })).toBeEnabled();
  const requests = await page.evaluate(() => (window as unknown as { walletMessages: unknown[] }).walletMessages);
  expect(requests).toHaveLength(1);
  expect(JSON.stringify(requests)).toContain("Jamal Ferguson");
  expect(JSON.stringify(requests)).toContain("Does Jamal use TypeScript?");
  expect(JSON.stringify(requests)).not.toContain("Hosted answer about React.");
  expect(hostedBodies).toHaveLength(1);

  await chat.getByRole("button", { name: "New chat" }).click();
  await expect(chat.getByText("Wallet answer about TypeScript.")).not.toBeVisible();
  await chat.getByRole("button", { name: "Disconnect" }).click();
  await expect(chat.getByRole("button", { name: "Send" })).toBeDisabled();
  await chat.getByRole("button", { name: "Little Jam", exact: true }).click();
  await expect(chat.getByText("Hosted answer about React.")).toBeVisible();
});

test("visitor mode keeps its connection and send controls on screen on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 670 });
  const chat = await openChat(page);
  await chat.getByRole("button", { name: "Use your own AI" }).click();
  await expect(chat.getByRole("button", { name: "Connect your AI" })).toBeInViewport();
  await expect(chat.getByRole("button", { name: "Send" })).toBeInViewport();
  await expect(chat.getByRole("button", { name: "Close Little Jam chat" })).toBeInViewport();
});
