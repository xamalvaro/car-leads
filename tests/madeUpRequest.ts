import type { Details, TypedRequest } from "@/leads/newLead";

type Changes = Partial<Omit<TypedRequest, "details">> & { details?: Partial<Details> };

/** A made-up shopper's request, complete and without mistakes: a phone call. */
export function typedRequest({ details, ...changes }: Changes = {}): TypedRequest {
  return {
    zipCode: "92553",
    dealerId: "",
    carUse: "family",
    ad: {},
    agreed: true,
    consentShown: "",
    website: "",
    ...changes,
    details: {
      timing: null,
      priceRange: null,
      request: "call",
      visitDay: null,
      visitTime: null,
      callTime: null,
      contactMethod: "call",
      name: "Test Shopper",
      mobile: "951-555-0100",
      email: "",
      wantedCar: "",
      tradeIn: null,
      downPayment: null,
      payment: null,
      incomeRange: null,
      incomeSource: null,
      incomeTime: null,
      ...details,
    },
  };
}
