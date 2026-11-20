import React, { createContext, useContext, useState } from "react";

const CURRENCIES = {
  INR: { code: "INR", symbol: "₹", rate: 1, label: "INR (₹)" },
  USD: { code: "USD", symbol: "$", rate: 0.0116, label: "USD ($)" },
  EUR: { code: "EUR", symbol: "€", rate: 0.0109, label: "EUR (€)" },
  GBP: { code: "GBP", symbol: "£", rate: 0.0091, label: "GBP (£)" },
  AED: { code: "AED", symbol: "AED ", rate: 0.0427, label: "AED (د.إ)" },
};

const CurrencyContext = createContext();

export function CurrencyProvider({ children }) {
  const [currency, setCurrency] = useState(CURRENCIES.INR);

  const formatPrice = (amountInINR) => {
    if (!amountInINR || isNaN(amountInINR)) return `${currency.symbol}0`;
    const num = Number(amountInINR);
    const converted = num * currency.rate;

    if (currency.code === "INR") {
      return `${currency.symbol}${Math.round(converted).toLocaleString("en-IN")}`;
    }
    return `${currency.symbol}${Math.round(converted).toLocaleString("en-US")}`;
  };

  const changeCurrency = (code) => {
    if (CURRENCIES[code]) {
      setCurrency(CURRENCIES[code]);
    }
  };

  return (
    <CurrencyContext.Provider value={{ currency, formatPrice, changeCurrency, currencies: Object.values(CURRENCIES) }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    return {
      currency: CURRENCIES.INR,
      formatPrice: (amt) => `₹${Number(amt || 0).toLocaleString("en-IN")}`,
      changeCurrency: () => {},
      currencies: Object.values(CURRENCIES),
    };
  }
  return context;
}
