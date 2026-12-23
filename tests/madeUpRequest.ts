import type { Details, TypedRequest } from "@/leads/newLead";

type Changes = Partial<Omit<TypedRequest, "details">> & { details?: Partial<Details> };

/** A made-up shopper's request, complete and without mistakes: a phone call. */
export function typedRequest({ details, ...changes }: Changes = {}): TypedRequest {
  return {
    zipCode: "92553",
    dealerId: "",
    answers: {
      carUse: "family",
      total: 600,
      insurance: 150,
      gas: "unsure",
      downPayment: 0,
      timing: "thisWeek",
    },
    ad: {},
    agreed: true,
    consentShown: "",
    website: "",
    ...changes,
    details: {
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
      payment: null,
      incomeRange: null,
      incomeSource: null,
      incomeTime: null,
      ...details,
    },
  };
}
