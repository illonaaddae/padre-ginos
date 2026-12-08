import { render } from "@testing-library/react";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import createFetchMock from "vitest-fetch-mock";
import { Route } from "../routes/order.lazy";
import { CartContext } from "../contexts";

const fetchMocker = createFetchMock(vi);
fetchMocker.enableMocks();

function Wrapper() {
  const cartHook = useState([]);
  return (
    <CartContext.Provider value={cartHook}>
      <Route.options.component />
    </CartContext.Provider>
  );
}

test("checkout sends only pizza ids, sizes and quantities", async () => {
  fetchMocker.mockResponse((req) => {
    if (req.url.endsWith("/api/pizzas")) {
      return JSON.stringify([
        {
          id: "pepperoni",
          name: "The Pepperoni Pizza",
          description: "Pepperoni",
          image: "/public/pizzas/pepperoni.webp",
          sizes: { S: 9.75, M: 12.5, L: 15.5 },
        },
      ]);
    }
    return JSON.stringify({ orderId: 1 });
  });

  const screen = render(<Wrapper />);

  const checkoutBtn = await screen.findByRole(
    "button",
    { name: "Checkout" },
    { timeout: 4000 },
  );
  screen.getByRole("button", { name: "Add to Cart" }).click();
  await screen.findByText("The Pepperoni Pizza", { selector: ".type" });
  checkoutBtn.click();

  await vi.waitFor(() => {
    expect(
      fetchMocker.requests().some((r) => r.url.endsWith("api/order")),
    ).toBe(true);
  });

  const call = fetchMocker.mock.calls.find(([url]) => url === "api/order");
  const body = JSON.parse(call[1].body);
  expect(body).toEqual({
    cart: [{ pizza: { id: "pepperoni" }, size: "M", quantity: 1 }],
  });
}, 10000);
