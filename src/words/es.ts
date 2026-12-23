import type { Words } from "./words";

export const es: Words = {
  brand: "[Brand name]",
  languageSwitch: "Idioma",
  nightView: "Vista de noche",
  landing: {
    headline: "Conoce tu presupuesto antes de ir al concesionario",
    intro: "Seis preguntas rápidas. Recibes un plan gratis para llevar contigo.",
    promises: {
      noSocialSecurity: "Sin número de Seguro Social",
      noCreditCheck: "Sin revisión de crédito",
      noContactDetails: "Ves tu plan sin dar tus datos",
    },
    carUseQuestion: "¿Para qué usarás más el auto?",
  },
  carUse: {
    family: "Familia",
    work: "Trabajo",
    school: "Escuela",
    errands: "Mandados",
  },
  questions: {
    total: {
      title: "¿Cuánto puedes gastar al mes?",
      help: "Todo junto: el auto, la seguranza y la gasolina.",
    },
    insurance: { title: "¿Seguranza al mes?", help: "Un cálculo aproximado está bien." },
    gas: { title: "¿Gasolina al mes?", help: "Un cálculo aproximado está bien." },
    downPayment: {
      title: "¿Cuánto podrías dar de pago inicial?",
      help: "Una sola vez, el día que compras.",
    },
    timing: {
      title: "¿Cuándo lo necesitas?",
      help: "Tus primeros pasos dependen de esto.",
    },
    progress: "{number} de {count}",
    unsure: "No lo sé",
    otherAmount: "Otra cantidad",
    typeAmount: "Escribe una cantidad",
    useAmount: "Usar esta",
    wrongAmount: "Escribe dólares enteros, de {least} a {most}.",
    back: "Atrás",
    next: "Siguiente",
  },
  answerNames: {
    carUse: "Uso",
    total: "Total al mes",
    insurance: "Seguranza",
    gas: "Gasolina",
    downPayment: "Pago inicial",
    timing: "Cuándo",
  },
  timing: {
    thisWeek: "Esta semana",
    thisMonth: "Este mes",
    justLooking: "Solo estoy viendo",
  },
  noDownPayment: "Nada todavía",
  plan: {
    title: "Tu plan de presupuesto",
    left: {
      complete: "para el auto mismo, cada mes",
      insurance: "cada mes, antes de la seguranza",
      gas: "cada mes, antes de la gasolina",
      insuranceAndGas: "cada mes, antes de la seguranza y la gasolina",
      over: "más que tu total mensual, antes de pagar un auto",
    },
    note: "Calculado con tus respuestas. No es una oferta de préstamo.",
    missing: {
      title: "Todavía falta",
      text: "Este plan no incluye lo que no sabías, así que quedará menos para el auto. Averígualo y luego cambia tu respuesta.",
      insurance: "Seguranza: pide una cotización.",
      gas: "Gasolina: suma lo que pagaste el mes pasado.",
    },
    overspent: {
      title: "Con estos números no queda nada para un auto",
      text: "Prueba otros números o compara cotizaciones de seguranza.",
    },
    tooLittle: {
      title: "Es muy poco para un auto",
      text: "Por eso todavía no te sugerimos uno. Un auto con seguranza más barata, o más tiempo para ahorrar, podría cambiarlo.",
    },
    carType: {
      family: {
        title: "Una SUV pequeña o un sedán mediano puede servir para la familia",
        text: "Lleva las sillas de los niños y pruébalas atrás.",
      },
      work: {
        title: "Una pickup o un sedán amplio puede servir para el trabajo",
        text: "Lleva tu herramienta o bolsa más grande y mira si cabe.",
      },
      school: {
        title: "Un hatchback compacto puede servir para la escuela",
        text: "Pregunta cuánto cuesta la seguranza para cada conductor.",
      },
      errands: {
        title: "Un sedán compacto puede servir para los mandados",
        text: "Prueba a estacionarlo antes de decidir.",
      },
    },
    firstSteps: {
      title: "Haz esto primero",
      thisWeek: {
        one: "Pide una cotización de seguranza hoy, antes de elegir un auto.",
        two: "Junta tus documentos en una carpeta esta noche.",
        three: "Llama antes, para que el auto que quieres esté ahí.",
      },
      thisMonth: {
        one: "Pide cotizaciones de seguranza para dos tipos de auto.",
        two: "Visita al menos dos lugares antes de decidir.",
        three: "Piénsalo una noche antes de firmar.",
      },
      justLooking: {
        one: "Guarda este plan. Nada en él se vence.",
        two: "Pide una cotización de seguranza para tener un número real.",
        three: "Aparta dinero cada mes para tu pago inicial.",
      },
    },
    askDealer: {
      title: "Pregunta al concesionario",
      text: "Aquí no mostramos precios de autos, así que haz esta pregunta primero.",
      car: "¿Qué tienen que quede en {amount} al mes, con todos los cargos incluidos?",
      carInsuranceAndGas:
        "Mi total es {amount} al mes, con seguranza y gasolina incluidas. ¿Qué me queda bien?",
      fullPrice: "¿Cuál es el precio completo con todos los cargos?",
      mechanic: "¿Puede revisarlo antes mi propio mecánico?",
    },
    downPayment: {
      some: {
        title: "Tus {amount} de pago inicial",
        text: "Pregunta qué cargos se pagan ese día, para que no te sorprendan. Guarda un poco para el primer pago de la seguranza.",
      },
      none: {
        title: "Sin pago inicial todavía",
        text: "Díselo al concesionario desde el principio. Pregunta qué cambia si esperas y ahorras primero.",
      },
      unsure: {
        title: "¿No sabes cuánto dar de pago inicial?",
        text: "Decide tu límite en casa, antes de que te pregunten. Guarda un poco para cargos y seguranza.",
      },
    },
    bring: {
      title: "Lleva contigo",
      license: "Licencia de conducir",
      income: "Prueba de ingresos",
      address: "Prueba de domicilio",
      insurance: "Prueba de seguranza, si tienes. Si no, lleva una cotización.",
    },
    copy: "Copiar mi plan para compartir",
    copied: "Copiado. Pégalo en un mensaje.",
    copyFailed: "No se pudo copiar aquí. Toma una captura de pantalla.",
    changeNumbers: "Cambiar mis números",
    changeOne: "Cambiar una respuesta",
  },
};
