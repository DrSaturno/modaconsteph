/* Textos fijos de la web. Reseñas y datos de la presentación de Steph son los de su web actual. */

export const RESENAS = [
  { autora: 'Marina Lopez', texto: 'Hermosa experiencia! Steph es una profe maravillosa, gran profesional. Hice el curso de colorimetría y automaquillaje, aprendí un montón y conocí gente maravillosa. Ya me anoté en otro curso! GRACIAS Steph!' },
  { autora: 'Brenda Chuquimia', texto: 'Estuve 2 meses aprendiendo con Steph, fue la mejor decisión q tomé, aprendes desde cero sobre colorimetría, técnicas, tips. Ella es muy amable y cálida a la hora de explicar que se nota su pasión, lo transmite; es un buen ambiente donde la energía fluye, muy linda experiencia y con ganas de seguir aprendiendo.' },
];

export const PASOS = [
  { t: 'Elegí tu fecha', d: 'Explorá las próximas fechas y consultá los lugares disponibles en tiempo real.' },
  { t: 'Reservá online', d: 'Asegurá tu lugar con tarjeta, Mercado Pago o transferencia. Podés abonar el total o dejar una seña.' },
  { t: 'Recibí todos los detalles', d: 'Te enviaremos la confirmación, los recordatorios y la información necesaria para disfrutar de tu encuentro.' },
];

/** Marca del párrafo que lleva el link a la Política de cambios (la web lo reemplaza por el texto con el link). */
export const POLITICA = '{politica}';

/** Preguntas frecuentes, con los textos que pasó Steph (2026-11-18). */
export const PREGUNTAS = [
  { q: '¿Necesito experiencia previa?', a: ['¡Para nada! Tenemos propuestas tanto para quienes quieren empezar desde cero como para quienes buscan perfeccionar sus conocimientos. Lo importante es que tengas ganas de aprender, descubrir nuevas herramientas y disfrutar de la experiencia.'] },
  { q: '¿Cómo reservo mi lugar?', a: ['¡Es muy fácil! Elegí la propuesta y la fecha que más te guste, completá tus datos y realizá el pago online. Vas a poder consultar los lugares disponibles en tiempo real y recibirás la confirmación de tu reserva por mail.'] },
  { q: '¿Puedo ir con una amiga?', a: ['¡Claro que sí! Podés venir acompañada a una sesión personalizada, organizar una experiencia privada con tu grupo o inscribirte junto a una amiga en nuestros talleres grupales. ¡Elegí la opción que más les guste!'] },
  { q: '¿Qué pasa si no puedo asistir?', a: [
    'Sabemos que pueden surgir imprevistos. Si necesitás cambiar tu fecha, podés solicitar una única reprogramación avisándonos con al menos 48 horas de anticipación, sujeta a disponibilidad.',
    'Las cancelaciones fuera de ese plazo y las inasistencias no permiten reprogramar ni solicitar reintegros, sin perjuicio de tus derechos como consumidor.',
    POLITICA,
  ] },
];
