import { describe, expect, it } from "vitest";
import { isPrice, messageLink, offerMessage, sendsBy } from "@/leads/offerMessage";
import type { Car } from "@/stock/car";

const crv: Car = {
  id: "T1", year: 2021, make: "Honda", model: "CR-V", trim: "EX", bodyType: "suv", miles: 39400, price: 26400,
  listing: null,
};
const rav4: Car = { ...crv, id: "T2", make: "Toyota", model: "RAV4", trim: null, price: 25900 };
const shared = { name: "Test Shopper", dealerName: "Sample Motors", priceRange: null };

describe("offerMessage", () => {
  it("lists each car with its total price, and says what is extra", () => {
    const { body } = offerMessage({ ...shared, language: "en", cars: [crv, rav4] });
    expect(body).toContain("Hi Test, this is Sample Motors.\nHere are 2 cars");
    expect(body).toContain("1. 2021 Honda CR-V EX, 39,400 miles, $26,400\n2. 2021 Toyota RAV4, 39,400 miles, $25,900");
    expect(body).toContain("Taxes and government fees are extra");
  });

  it("gives each car's listing under it, but only a normal web address", () => {
    const listing = "https://dealer.example/cars/T1";
    const cars = [{ ...crv, listing }, { ...rav4, listing: "javascript:alert(1)" }];
    const { body } = offerMessage({ ...shared, language: "en", cars });
    expect(body).toContain(`$26,400\n${listing}\n2. 2021 Toyota RAV4`);
    expect(body).not.toContain("javascript");
  });

  it("says which car is outside the price range they chose", () => {
    const cars = [{ ...crv, price: 21000 }, { ...rav4, price: 19000 }];
    const { body } = offerMessage({ ...shared, language: "en", priceRange: "from15000", cars });
    expect(body).toContain("$21,000 (not in the price range you chose)");
    expect(body).toMatch(/\$19,000$/m);
  });

  it("is in the shopper's language, and speaks of one car when it is one", () => {
    const { subject, body } = offerMessage({ ...shared, language: "es", cars: [crv] });
    expect(subject).toBe("Autos de Sample Motors");
    expect(body).toContain("Este auto lo elegimos para ti:");
    expect(body).toContain("39,400 millas, $26,400");
  });
});

describe("messageLink", () => {
  const message = { subject: "Cars & more", body: "Hi & welcome\n$1?" };

  it("opens a text to a shopper with a mobile number", () => {
    const shopper = { contactMethod: "call", mobile: "951-555-0100", email: null } as const;
    expect(messageLink(shopper, message)).toBe(
      "sms:+19515550100?&body=Hi%20%26%20welcome%0A%241%3F",
    );
  });

  it("opens an email that nothing typed by the shopper can change", () => {
    const shopper = { contactMethod: "email", mobile: null, email: "a?bcc=b@example.com" } as const;
    expect(messageLink(shopper, message)).toBe(
      "mailto:a%3Fbcc%3Db%40example.com?subject=Cars%20%26%20more&body=Hi%20%26%20welcome%0A%241%3F",
    );
  });

  it("follows how they want to be contacted", () => {
    const both = { mobile: "951-555-0100", email: "a@example.com" };
    expect(sendsBy({ ...both, contactMethod: "email" })).toBe("email");
    expect(sendsBy({ ...both, contactMethod: "text" })).toBe("text");
    expect(sendsBy({ ...both, mobile: null, contactMethod: "text" })).toBe("email");
  });
});

it.each([[17000, true], [0, false], [-5, false], [1.5, false], [NaN, false], ["17000", false], [1e6, false]])(
  "isPrice(%j) is %j",
  (price, expected) => expect(isPrice(price)).toBe(expected),
);
